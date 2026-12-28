import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerIdentity, requireRole, isServerIdentity } from '@/lib/auth-server'
import { logActivity, notify } from '@/lib/notify'
import { MAX_REPORT_TEXT, type ReportDraft } from '@/lib/reports'
import { loadReports } from '@/lib/reports-server'

/* ------------------------------------------------------------------ */
/* GET  /api/reports[?projectId=] — progress reports by project        */
/* POST /api/reports — a student saves a draft or sends the report     */
/* ------------------------------------------------------------------ */

export async function GET(req: NextRequest) {
  const identity = getServerIdentity(req)
  if (!identity) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  const projectId = new URL(req.url).searchParams.get('projectId')
  if (identity.role === 'ADMIN' && !projectId) return NextResponse.json({ error: 'projectId is required' }, { status: 400 })
  return NextResponse.json({ projects: await loadReports(identity, projectId ? { id: projectId } : {}) })
}

/** Only files that came from our own upload route, so a link can't lead anywhere else. */
const UPLOADED_FILE = /^\/uploads\/[\w-]+\.\w+$/

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT'])
  if (!isServerIdentity(identity)) return identity

  const body = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  const { projectId, send } = body
  if (typeof projectId !== 'string' || !projectId) return NextResponse.json({ error: 'projectId is required' }, { status: 400 })

  const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null)
  const words: ReportDraft = {
    finished: text(body.finished),
    next: text(body.next),
    blockers: text(body.blockers),
    fileUrl: text(body.fileUrl),
    fileName: text(body.fileName)?.slice(0, 200) ?? null,
  }
  if ([words.finished, words.next, words.blockers].some((t) => t && t.length > MAX_REPORT_TEXT)) {
    return NextResponse.json({ error: `Keep each answer under ${MAX_REPORT_TEXT} characters` }, { status: 400 })
  }
  if (words.fileUrl && !UPLOADED_FILE.test(words.fileUrl)) return NextResponse.json({ error: 'Add the file again' }, { status: 400 })
  if (!words.fileUrl) words.fileName = null
  if (send === true && (!words.finished || !words.next)) {
    return NextResponse.json({ error: 'Write what you finished and what is next' }, { status: 400 })
  }

  const [found] = await loadReports(identity, { id: projectId })
  const mine = found?.students[0]
  if (!mine) return NextResponse.json({ error: 'You are not on this project' }, { status: 403 })
  if (mine.state.kind === 'closed') return NextResponse.json({ error: 'This project is finished' }, { status: 409 })
  // The screen says which report it is showing, so a second click on Send can
  // never send the next report as well.
  if (mine.state.kind === 'sent' || mine.state.dueAt !== (body.dueAt ?? null) || mine.reports.length + 1 !== body.number) {
    return NextResponse.json({ error: 'This report was already sent, or its date changed. Refresh to see it.' }, { status: 409 })
  }

  const project = await db.project.findUnique({ where: { id: projectId }, select: { title: true, supervisorId: true } })
  const student = mine.student
  const data = {
    ...words,
    type: 'PROGRESS_REPORT',
    title: `Progress report ${mine.reports.length + 1}, ${project!.title}`,
    studentName: student.name,
    studentAvatar: student.avatar,
    // Reports go to the project's own supervisor.
    supervisorId: project!.supervisorId,
    projectName: project!.title,
    dueAt: mine.state.dueAt ? new Date(mine.state.dueAt) : null,
    status: send === true ? 'PENDING' : 'DRAFT',
    submittedAt: new Date(),
  }

  try {
    const { count } = await db.submission.updateMany({ where: { projectId, studentId: student.id, type: 'PROGRESS_REPORT', status: 'DRAFT' }, data })
    if (count === 0) await db.submission.create({ data: { ...data, projectId, studentId: student.id } })
  } catch (err) {
    // One report for each due date: the database refuses a second.
    if ((err as { code?: string }).code === 'P2002') return NextResponse.json({ error: 'This report was already sent. Refresh to see it.' }, { status: 409 })
    throw err
  }

  if (send === true) {
    try {
      const actor = { actorId: student.id, actorName: student.name, actorAvatar: student.avatar }
      if (data.supervisorId) {
        await notify({ ...actor, recipientId: data.supervisorId, message: `sent a progress report for "${data.projectName}"`, type: 'ASSIGNMENT', link: '/reports' })
      }
      await logActivity({ ...actor, verb: 'SUBMITTED', objectName: data.title, context: data.projectName })
    } catch (err) {
      console.error('[reports] notify failed:', err)
    }
  }
  return NextResponse.json({ ok: true })
}
