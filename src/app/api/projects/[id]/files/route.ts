import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { checkAttachment } from '@/lib/attachments'
import { projectAccess } from '@/lib/project-access'
import { MAX_FILE_NAME, type ProjectFiles, type SentFile } from '@/lib/project-files'
import { storedStagesFor } from '@/lib/proposal-workflow'
import { loadReports } from '@/lib/reports-server'

/* ------------------------------------------------------------------ */
/* GET  /api/projects/[id]/files — the project's files, and the ones   */
/*      sent with its proposal and reports                             */
/* POST /api/projects/[id]/files — a member or the supervisor adds one */
/* ------------------------------------------------------------------ */

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const access = await projectAccess(req, id, ['supervisor', 'member', 'admin'], 'Only the people on this project can see its files')
  if (access instanceof NextResponse) return access
  const { identity, part } = access

  const [files, proposals, reports] = await Promise.all([
    db.projectFile.findMany({ where: { projectId: id }, orderBy: { createdAt: 'desc' } }),
    // A student can write any projectId on a draft. Approving it is what makes the link real.
    db.proposal.findMany({
      where: { projectId: id, stage: { in: storedStagesFor('APPROVED') }, fileUrl: { not: null } },
      select: { id: true, studentName: true, fileUrl: true, fileName: true, submittedAt: true, createdAt: true },
    }),
    // This already leaves out what the person may not read: a student only gets their own reports.
    loadReports(identity, { id }),
  ])

  const sent: SentFile[] = [
    ...proposals.map((p) => ({ key: p.id, from: `Proposal by ${p.studentName}`, name: p.fileName, url: p.fileUrl!, sentAt: (p.submittedAt ?? p.createdAt).toISOString() })),
    ...reports.flatMap((p) => p.students).flatMap(({ student, reports: own }) =>
      own.flatMap((r) => (r.fileUrl ? [{ key: r.id, from: part === 'member' ? `Your report ${r.number}` : `Report ${r.number} by ${student.name}`, name: r.fileName, url: r.fileUrl, sentAt: r.submittedAt }] : []))
    ),
  ].sort((a, b) => b.sentAt.localeCompare(a.sentAt))

  const body: ProjectFiles = {
    items: files.map((f) => ({
      id: f.id, name: f.name, url: f.url, addedByName: f.addedByName, createdAt: f.createdAt.toISOString(),
      canRemove: part === 'supervisor' || (part === 'member' && f.addedById === identity.userId),
    })),
    sent,
    canAdd: part !== 'admin',
  }
  return NextResponse.json(body)
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const access = await projectAccess(req, id, ['supervisor', 'member'], 'Only the students and the supervisor of this project can add files')
  if (access instanceof NextResponse) return access

  const body = ((await req.json().catch(() => null)) ?? {}) as { name?: unknown; url?: unknown }
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name) return NextResponse.json({ error: 'Write a name for the file' }, { status: 400 })
  if (name.length > MAX_FILE_NAME) return NextResponse.json({ error: `Keep the name under ${MAX_FILE_NAME} characters` }, { status: 400 })
  const attachment = checkAttachment(typeof body.url === 'string' ? body.url.trim() : null, null)
  if ('error' in attachment) return NextResponse.json({ error: attachment.error }, { status: 400 })
  if (!attachment.fileUrl) return NextResponse.json({ error: 'Add a link or a file' }, { status: 400 })

  const person = await db.user.findUnique({ where: { id: access.identity.userId }, select: { name: true } })
  const item = await db.projectFile.create({
    data: { projectId: id, name, url: attachment.fileUrl, addedById: access.identity.userId, addedByName: person?.name ?? 'Unknown' },
    select: { id: true },
  })
  return NextResponse.json({ item }, { status: 201 })
}
