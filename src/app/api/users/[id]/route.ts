import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity, getServerIdentity } from '@/lib/auth-server'
import { withStatus } from '@/lib/project-status'
import { forgetActiveRole } from '@/lib/active-user'
import { hashPassword } from '@/lib/password'
import { notify } from '@/lib/notify'
import { TX_OPTIONS } from '@/lib/project-team'
import { UserAdminError, countOpenWork, handOver, lockAdmins, renameCopies, roleChangeProblem } from '@/lib/user-admin'

const ROLE_VALUES = ['STUDENT', 'FACULTY', 'SUPERVISOR', 'ADMIN']

/** Answers with the reason when an admin's change is refused. */
function refusal(err: unknown) {
  if (err instanceof UserAdminError) return NextResponse.json({ error: err.message }, { status: err.status })
  if ((err as { code?: string })?.code === 'P2002') return NextResponse.json({ error: 'Somebody else already uses this email' }, { status: 409 })
  throw err
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // A profile holds an email address, so it is for signed-in people only.
  if (!getServerIdentity(req)) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { id } = await params
  const item = await db.user.findUnique({ where: { id }, omit: { password: true } })
  if (!item) return NextResponse.json({ error: 'not found' }, { status: 404 })

  // Fetch projects where this user is a team member OR is the supervisor
  const projects = await db.project.findMany({
    where: { OR: [{ supervisorId: id }, { members: { some: { studentId: id } } }] },
  })

  // Fetch supervisor info if the user has a supervisorId
  let supervisor: { id: string; name: string; avatar: string | null; title: string | null } | null = null
  if (item.supervisorId) {
    const sup = await db.user.findUnique({ where: { id: item.supervisorId } })
    if (sup) supervisor = { id: sup.id, name: sup.name, avatar: sup.avatar, title: sup.title }
  }

  // Fetch follow counts
  const followersCount = await db.follow.count({ where: { followingId: id } })
  const followingCount = await db.follow.count({ where: { followerId: id } })

  // Fetch submissions count for this user (as student)
  const submissionsCount = await db.submission.count({ where: { studentId: id, status: { not: 'DRAFT' } } })

  return NextResponse.json({ item, projects: projects.map((p) => withStatus(p)), supervisor, followersCount, followingCount, submissionsCount })
}

/**
 * An admin edits somebody's account: name, email, role, faculty, title, a new
 * password, or a student's supervisor. Only the fields that are sent change.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const body = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  const bad = (error: string) => NextResponse.json({ error }, { status: 400 })
  /** undefined: not sent. null: sent empty. */
  const text = (key: string) => (body[key] === undefined ? undefined : typeof body[key] === 'string' ? (body[key] as string).trim() || null : null)

  const name = text('name')
  const email = text('email')?.toLowerCase()
  const role = text('role')
  const title = text('title')
  const departmentId = text('departmentId')
  const supervisorId = text('supervisorId')
  const password = text('password')

  if (name !== undefined && (!name || name.length < 2 || name.length > 200)) return bad('Write the full name')
  if (body.email !== undefined && (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return bad('Write a correct email address')
  if (role !== undefined && (!role || !ROLE_VALUES.includes(role))) return bad(`role must be one of ${ROLE_VALUES.join(', ')}`)
  if (body.password !== undefined && (!password || password.length < 6)) return bad('Use at least 6 letters or numbers for the password')
  // Your own password needs the old one: PUT /api/users/[id]/profile.
  if (password && id === identity.userId) return bad('Change your own password in Settings')

  if (departmentId && !(await db.department.findUnique({ where: { id: departmentId } }))) return bad('department not found')
  if (supervisorId) {
    const sup = await db.user.findUnique({ where: { id: supervisorId } })
    if (!sup || sup.removedAt || !['SUPERVISOR', 'ADMIN'].includes(sup.role)) return bad('supervisorId must reference a real supervisor')
  }

  const data = {
    ...(name && { name }),
    ...(email && { email }),
    ...(role && { role }),
    ...(title !== undefined && { title }),
    ...(departmentId !== undefined && { departmentId }),
    ...(supervisorId !== undefined && { supervisorId }),
    // It also ends their open sessions, which may be somebody else's.
    ...(password && { password: hashPassword(password), sessionVersion: { increment: 1 } }),
  }
  if (Object.keys(data).length === 0) return bad('Nothing to change')

  try {
    const item = await db.$transaction(async (tx) => {
      if (role) await lockAdmins(tx, identity.userId)
      const existing = await tx.user.findUnique({ where: { id } })
      if (!existing) throw new UserAdminError(404, 'not found')
      if (existing.removedAt) throw new UserAdminError(400, 'Restore this person first')
      if (role && role !== existing.role) {
        if (id === identity.userId) throw new UserAdminError(400, 'You cannot change your own role')
        const problem = await roleChangeProblem(tx, existing)
        if (problem) throw new UserAdminError(409, problem)
        // Only a student has a supervisor.
        if (role !== 'STUDENT') Object.assign(data, { supervisorId: null })
      }
      const updated = await tx.user.update({ where: { id }, data })
      if (name && name !== existing.name) await renameCopies(tx, id, name)
      return updated
    }, TX_OPTIONS)
    forgetActiveRole(id)
    return NextResponse.json({ item })
  } catch (err) {
    return refusal(err)
  }
}

/**
 * An admin removes somebody. The row stays, because projects, scores, reports
 * and messages point at it: the person can no longer sign in and is left out of
 * lists, and POST /api/users/[id]/restore brings them back. Students and
 * unfinished work must go to another supervisor (`giveTo`), or nobody could
 * decide on them.
 */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['ADMIN'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  if (id === identity.userId) return NextResponse.json({ error: 'You cannot remove your own account' }, { status: 400 })
  const { giveTo } = ((await req.json().catch(() => null)) ?? {}) as { giveTo?: unknown }

  try {
    const done = await db.$transaction(async (tx) => {
      await lockAdmins(tx, identity.userId)
      const person = await tx.user.findUnique({ where: { id } })
      if (!person) throw new UserAdminError(404, 'not found')
      if (person.removedAt) return null

      const work = await countOpenWork(tx, id)
      let next: { id: string; name: string; avatar: string | null } | null = null
      if (work.students + work.projects + work.proposals > 0) {
        next = typeof giveTo === 'string' && giveTo !== id
          ? await tx.user.findFirst({ where: { id: giveTo, role: 'SUPERVISOR', removedAt: null }, select: { id: true, name: true, avatar: true } })
          : null
        if (!next) throw new UserAdminError(409, `Choose another supervisor for the work of ${person.name}`)
      }
      if (next) await handOver(tx, id, next)
      await tx.telegramCode.deleteMany({ where: { userId: id } })
      await tx.user.update({ where: { id }, data: { removedAt: new Date() } })
      return next && { person, next }
    }, TX_OPTIONS)
    forgetActiveRole(id)

    if (done) {
      const admin = await db.user.findUnique({ where: { id: identity.userId }, select: { name: true, avatar: true } })
      await notify({
        recipientId: done.next.id,
        actorId: identity.userId,
        actorName: admin?.name ?? 'The admin',
        actorAvatar: admin?.avatar,
        message: `gave you the students and unfinished work of ${done.person.name}.`,
        type: 'ASSIGNMENT',
        priority: 'IMPORTANT',
        link: '/projects',
      }).catch((err) => console.error('[users] notify failed:', err))
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    return refusal(err)
  }
}
