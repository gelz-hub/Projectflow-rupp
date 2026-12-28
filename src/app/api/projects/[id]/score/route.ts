import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerIdentity, requireRole, isServerIdentity } from '@/lib/auth-server'
import { notify } from '@/lib/notify'
import { getMembers, TX_OPTIONS } from '@/lib/project-team'
import { checkScoreParts, effectiveMode, projectScoreParts, roundPoints, type ScoreResponse, type ScoringMode, type TeamType } from '@/lib/scoring'

/* ------------------------------------------------------------------ */
/* GET /api/projects/[id]/score — supervisor: the sheet, draft or not; */
/*     student on the project: their own published score; admin: the   */
/*     published sheet, read only.                                     */
/* PUT /api/projects/[id]/score — save or publish (supervisor only)    */
/* ------------------------------------------------------------------ */

const PROJECT_FIELDS = { id: true, title: true, teamType: true, scoringMode: true, scoreParts: true, supervisorId: true, supervisorName: true } as const

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const { id } = await params
  const project = await db.project.findUnique({ where: { id }, select: PROJECT_FIELDS })
  if (!project) return NextResponse.json({ error: 'not found' }, { status: 404 })

  const members = await getMembers(id)
  const canScore = identity.role === 'SUPERVISOR' && project.supervisorId === identity.userId
  const isMember = identity.role === 'STUDENT' && members.some((m) => m.id === identity.userId)
  if (!canScore && !isMember && identity.role !== 'ADMIN') {
    return NextResponse.json({ error: "You do not have access to this project's score" }, { status: 403 })
  }

  const sheet = await db.projectScore.findUnique({
    where: { projectId: id },
    include: { entries: { orderBy: { position: 'asc' } } },
  })

  // A draft is visible to the supervisor only.
  const visible = sheet && (canScore || sheet.publishedAt) ? sheet : null
  const memberIds = new Set(members.map((m) => m.id))
  const body: ScoreResponse = {
    project: {
      id: project.id,
      title: project.title,
      teamType: project.teamType as TeamType,
      scoringMode: project.scoringMode as ScoringMode,
      supervisorName: project.supervisorName,
    },
    members,
    canScore,
    // Before publishing, the parts are part of the supervisor's draft.
    parts: canScore || visible ? projectScoreParts(project.scoreParts) : [],
    score: visible && {
      mode: visible.mode as ScoringMode,
      message: visible.message,
      scoredByName: visible.scoredByName,
      publishedAt: visible.publishedAt?.toISOString() ?? null,
      entries: visible.entries
        // A student never receives a teammate's score.
        .filter((e) => e.studentId === null || (isMember ? e.studentId === identity.userId : memberIds.has(e.studentId)))
        .map(({ studentId, part, label, maxPoints, points, comment }) => ({ studentId, part, label, maxPoints, points, comment })),
    },
  }
  return NextResponse.json(body)
}

interface EntryInput {
  studentId?: string | null
  part?: string
  points?: number | null
  comment?: string | null
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = requireRole(req, ['SUPERVISOR'])
  if (!isServerIdentity(identity)) return identity

  const { id } = await params
  const project = await db.project.findUnique({ where: { id }, select: PROJECT_FIELDS })
  if (!project) return NextResponse.json({ error: 'not found' }, { status: 404 })
  if (project.supervisorId !== identity.userId) {
    return NextResponse.json({ error: "Only this project's supervisor can give scores" }, { status: 403 })
  }

  const body = ((await req.json().catch(() => null)) ?? {}) as {
    mode?: string
    message?: string
    publish?: boolean
    /** The supervisor's own parts. Left out: keep the project's current ones. */
    parts?: unknown
    entries?: EntryInput[]
  }
  const publish = body.publish === true
  if (project.teamType === 'TEAM' && body.mode !== 'SHARED' && body.mode !== 'INDIVIDUAL') {
    return NextResponse.json({ error: 'Choose how to score the team' }, { status: 400 })
  }
  const mode = effectiveMode(project.teamType, body.mode ?? '')

  const parts = body.parts === undefined ? projectScoreParts(project.scoreParts) : checkScoreParts(body.parts)
  if ('error' in parts) return NextResponse.json({ error: parts.error }, { status: 400 })

  const members = await getMembers(id)
  if (members.length === 0) {
    return NextResponse.json({ error: 'Add the students to this project before scoring it' }, { status: 400 })
  }

  const given = new Map<string, EntryInput>()
  for (const e of Array.isArray(body.entries) ? body.entries : []) given.set(`${e?.studentId ?? ''}:${e?.part}`, e)

  // Build one entry for every student and part, so none can be missing or extra.
  const targets: { id: string | null; name: string }[] = mode === 'SHARED' ? [{ id: null, name: 'the team' }] : members
  const entries: { studentId: string | null; part: string; label: string; maxPoints: number; points: number | null; comment: string | null; position: number }[] = []
  for (const target of targets) {
    for (const [position, part] of parts.entries()) {
      const input = given.get(`${target.id ?? ''}:${part.id}`)
      const points = input?.points ?? null
      if (points === null && publish) {
        return NextResponse.json({ error: `Fill in ${part.label} for ${target.name} before publishing` }, { status: 400 })
      }
      if (points !== null && (typeof points !== 'number' || !Number.isFinite(points) || points < 0 || points > part.maxPoints)) {
        return NextResponse.json({ error: `${part.label} for ${target.name} must be from 0 to ${part.maxPoints}` }, { status: 400 })
      }
      const comment = typeof input?.comment === 'string' ? input.comment.trim() : ''
      entries.push({
        studentId: target.id,
        part: part.id,
        label: part.label,
        maxPoints: part.maxPoints,
        points: points === null ? null : roundPoints(points),
        comment: comment || null,
        position,
      })
    }
  }

  const supervisor = await db.user.findUnique({ where: { id: identity.userId }, select: { name: true, avatar: true } })
  const scoredByName = supervisor?.name ?? project.supervisorName
  const message = typeof body.message === 'string' ? body.message.trim() || null : null

  const result = await db.$transaction(async (tx) => {
    const before = await tx.projectScore.findUnique({ where: { projectId: id }, select: { publishedAt: true } })
    // Students can already see a published score, so it can only be replaced by
    // another complete one, never turned back into a draft. The parts are saved
    // together with the points, so changing them can't alter a published score
    // until the supervisor publishes a new one.
    if (before?.publishedAt && !publish) return null
    const data = {
      mode,
      message,
      scoredById: identity.userId,
      scoredByName,
      publishedAt: publish ? new Date() : null,
    }
    const sheet = await tx.projectScore.upsert({ where: { projectId: id }, create: { projectId: id, ...data }, update: data })
    await tx.scoreEntry.deleteMany({ where: { scoreId: sheet.id } })
    await tx.scoreEntry.createMany({ data: entries.map((e) => ({ ...e, scoreId: sheet.id })) })
    await tx.project.update({ where: { id }, data: { scoringMode: mode, scoreParts: parts.map((p) => ({ ...p })) } })
    return { firstTime: !before?.publishedAt }
  }, TX_OPTIONS)

  if (!result) {
    return NextResponse.json({ error: 'This score is already published. Publish your changes instead.' }, { status: 409 })
  }

  if (publish) {
    const sent = await Promise.allSettled(
      members.map((m) =>
        notify({
          recipientId: m.id,
          actorId: identity.userId,
          actorName: scoredByName,
          actorAvatar: supervisor?.avatar,
          message: result.firstTime ? `published your score for "${project.title}"` : `updated your score for "${project.title}"`,
          type: 'APPROVAL',
          priority: 'IMPORTANT',
          link: '/my-projects',
        })
      )
    )
    for (const s of sent) if (s.status === 'rejected') console.error('[score] notify failed:', s.reason)
  }

  return NextResponse.json({ ok: true, published: publish })
}
