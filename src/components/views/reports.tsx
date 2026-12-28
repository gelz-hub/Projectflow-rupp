'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { useMessagePerson } from '@/hooks/use-message-person'
import { BlockTable, BlockTabs, DateRow, Empty, Field, Loading, PageBody, PageHeader, Panel, Person, Status } from '@/components/blocks'
import { FileRow, ReportList, ReportStatus, ReportText, daysLate, longDay, scheduleLabel, sentWhen } from '@/components/reports/report-parts'
import { ScheduleDialog } from '@/components/reports/schedule-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { dueLabel } from '@/lib/dates'
import { MAX_REPORT_TEXT, type ProjectReports, type ReportItem, type StudentReports } from '@/lib/reports'
import { cn } from '@/lib/utils'

async function post(url: string, method: 'POST' | 'PATCH', body?: object) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json?.error)
  return json
}
const failed = (title: string, err: unknown) => toast.error(title, { description: err instanceof Error ? err.message : undefined })

/* ---------- Student: write and send ---------- */

function ReportForm({ project, mine, reload }: { project: ProjectReports; mine: StudentReports; reload: () => void }) {
  const { draft, state } = mine
  const number = mine.reports.length + 1
  const [finished, setFinished] = React.useState(draft?.finished ?? '')
  const [next, setNext] = React.useState(draft?.next ?? '')
  const [blockers, setBlockers] = React.useState(draft?.blockers ?? '')
  const [file, setFile] = React.useState(draft?.fileUrl ? { url: draft.fileUrl, name: draft.fileName } : null)
  const [busy, setBusy] = React.useState<'save' | 'send' | 'upload' | null>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)
  if (state.kind !== 'open') return null
  const { dueAt } = state

  async function save(send: boolean) {
    if (send && (!finished.trim() || !next.trim())) {
      toast.error('Write what you finished and what is next')
      return
    }
    setBusy(send ? 'send' : 'save')
    try {
      await post('/api/reports', 'POST', { projectId: project.id, number, dueAt, finished, next, blockers, fileUrl: file?.url, fileName: file?.name, send })
      toast.success(send ? 'Report sent' : 'Draft saved', { description: send ? `${project.supervisorName} gets a notification.` : 'Only you can see it.' })
      reload()
    } catch (err) {
      failed(send ? 'Could not send the report' : 'Could not save the draft', err)
    } finally {
      setBusy(null)
    }
  }

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const chosen = input.files?.[0]
    if (!chosen) return
    setBusy('upload')
    try {
      const body = new FormData()
      body.append('file', chosen)
      const res = await fetch('/api/upload', { method: 'POST', body })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.description ?? json?.error)
      setFile({ url: json.file.url, name: json.file.originalName })
    } catch (err) {
      failed('Could not add the file', err)
    } finally {
      setBusy(null)
      input.value = ''
    }
  }

  return (
    <Panel
      title={`Report ${number}`}
      action={dueAt && <Status tone={state.late ? 'action' : 'waiting'}>{state.late ? daysLate(dueAt) : `Due ${format(new Date(dueAt), 'EEE d MMMM')}`}</Status>}
    >
      {state.late && dueAt && <p className="text-[17px]">This report was due on {longDay(dueAt)}. You can still send it.</p>}
      <Field id="report-finished" label="What did you finish?">
        <Textarea id="report-finished" rows={5} maxLength={MAX_REPORT_TEXT} value={finished} onChange={(e) => setFinished(e.target.value)} />
      </Field>
      <Field id="report-next" label="What is next?">
        <Textarea id="report-next" rows={5} maxLength={MAX_REPORT_TEXT} value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <Field id="report-blockers" label="Is anything blocking you? (optional)">
        <Input id="report-blockers" maxLength={MAX_REPORT_TEXT} value={blockers} onChange={(e) => setBlockers(e.target.value)} />
      </Field>
      <input ref={fileRef} type="file" className="hidden" onChange={upload} />
      {file ? (
        <FileRow url={file.url} name={file.name} onRemove={() => setFile(null)} />
      ) : (
        <Button variant="outline" className="w-fit" disabled={busy !== null} onClick={() => fileRef.current?.click()}>{busy === 'upload' ? 'Uploading…' : 'Add a file'}</Button>
      )}
      <div className="flex flex-wrap gap-3">
        <Button disabled={busy !== null} onClick={() => save(true)}>{busy === 'send' ? 'Sending…' : 'Send report'}</Button>
        <Button variant="outline" disabled={busy !== null} onClick={() => save(false)}>{busy === 'save' ? 'Saving…' : 'Save draft'}</Button>
      </div>
      <p className="text-[15px]">You cannot change a report after you send it.</p>
    </Panel>
  )
}

const HOW_OFTEN = { WEEKLY: 'One short report every week', MONTHLY: 'One report every month', SEMESTER: 'One report every semester' }

function StudentReportsScreen({ projects, reload }: { projects: ProjectReports[]; reload: () => void }) {
  const { params, navigate } = useAppStore()
  const [chosen, setChosen] = React.useState(typeof params.project === 'string' ? params.project : '')
  // Unless one was asked for, start with the project whose report is due first.
  const dueFirst = [...projects].sort((a, b) => urgency(a) - urgency(b))
  const project = projects.find((p) => p.id === chosen) ?? dueFirst[0]
  const mine = project?.students[0]

  return (
    <>
      <PageHeader title="Progress reports" subtitle={project && `${project.reportEvery ? HOW_OFTEN[project.reportEvery] : 'A short report'} keeps your supervisor up to date`} />
      <PageBody>
        {!project || !mine ? (
          <Empty title="No project yet" description="You can send reports after your supervisor approves your proposal." action={<Button onClick={() => navigate('proposals')}>Go to proposal</Button>} />
        ) : (
          <>
            {projects.length > 1 && <BlockTabs label="Project" value={project.id} onChange={setChosen} options={projects.map((p) => ({ value: p.id, label: p.title }))} />}
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
              {mine.state.kind === 'open' ? (
                <ReportForm key={`${project.id}-${mine.reports.length}-${mine.state.dueAt}`} project={project} mine={mine} reload={reload} />
              ) : (
                <Panel title={mine.state.kind === 'sent' ? 'You are up to date' : 'This project is finished'}>
                  {mine.state.kind === 'closed' ? <p className="text-[17px]">You do not need to send more reports.</p>
                    : mine.state.nextDue ? <DateRow date={mine.state.nextDue} title="Next report" detail={dueLabel(mine.state.nextDue)} />
                      : <p className="text-[17px]">{project.supervisorName} chooses the date of the next report. You get a notification.</p>}
                </Panel>
              )}
              <Panel title={mine.state.kind === 'open' ? 'Earlier reports' : 'Your reports'}><ReportList key={project.id} reports={mine.reports} /></Panel>
            </div>
          </>
        )}
      </PageBody>
    </>
  )
}

/** Projects with an open due date come first, then open ones without a date. */
function urgency(p: ProjectReports) {
  const state = p.students[0]?.state
  return state?.kind !== 'open' ? Infinity : state.dueAt ? +new Date(state.dueAt) : Number.MAX_SAFE_INTEGER
}

/* ---------- Supervisor: read and answer ---------- */

interface Row extends StudentReports { key: string; project: ProjectReports; unread: ReportItem[] }

const isLate = (r: StudentReports) => r.state.kind === 'open' && r.state.late

function toRows(projects: ProjectReports[]): Row[] {
  const rows = projects
    .flatMap((project) => project.students.map((s) => ({ ...s, key: `${project.id}:${s.student.id}`, project, unread: s.reports.filter((r) => r.status === 'PENDING') })))
    .filter((r) => r.state.kind !== 'closed' || r.unread.length > 0)
  const rank = (r: Row) => (r.unread.length ? 0 : isLate(r) ? 1 : 2)
  // The report that has waited longest comes first.
  const waitingSince = (r: Row) => +new Date(r.unread.at(-1)?.submittedAt ?? 0)
  return rows.sort((a, b) => rank(a) - rank(b) || waitingSince(a) - waitingSince(b) || a.student.name.localeCompare(b.student.name))
}

function rowDetail(r: Row) {
  if (r.unread.length > 1) return `${r.unread.length} reports to read`
  if (r.unread.length === 1) return `Sent ${sentWhen(r.unread[0].submittedAt)}`
  if (r.state.kind === 'open' && r.state.dueAt) return r.state.late ? daysLate(r.state.dueAt) : `Due ${format(new Date(r.state.dueAt), 'EEE d MMMM')}`
  return r.reports.length ? `Last sent ${sentWhen(r.reports[0].submittedAt)}` : 'No report yet'
}

function FeedbackPanel({ row, report, onDone }: { row: Row; report: ReportItem; onDone: () => void }) {
  const [feedback, setFeedback] = React.useState(report.feedback ?? '')
  const [busy, setBusy] = React.useState(false)
  const unread = report.status === 'PENDING'

  async function answer(words: string | undefined) {
    setBusy(true)
    try {
      await post(`/api/reports/${report.id}`, 'PATCH', { feedback: words })
      toast.success(words ? 'Feedback sent' : 'Marked as read', { description: `${row.student.name} gets a notification.` })
      onDone()
    } catch (err) {
      failed('Could not save your answer', err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title={`Report ${report.number}, ${row.student.name}`} action={<ReportStatus report={report} reading />}>
      <p className="text-[15px]">
        {row.project.title}. Sent {sentWhen(report.submittedAt)}{report.late && report.dueAt ? `, after it was due on ${longDay(report.dueAt)}` : ''}.
      </p>
      <ReportText report={report} />
      <Field id="report-feedback" label="Your feedback">
        <Textarea id="report-feedback" rows={5} maxLength={MAX_REPORT_TEXT} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-3">
        <Button disabled={busy || !feedback.trim() || feedback.trim() === report.feedback} onClick={() => answer(feedback.trim())}>{busy ? 'Saving…' : report.feedback ? 'Change feedback' : 'Send feedback'}</Button>
        {unread && <Button variant="outline" disabled={busy || !!feedback.trim()} onClick={() => answer(undefined)}>Mark as read</Button>}
      </div>
    </Panel>
  )
}

function SupervisorReportsScreen({ projects, reload }: { projects: ProjectReports[]; reload: () => void }) {
  const { params } = useAppStore()
  const { messagePerson, opening } = useMessagePerson()
  const [picked, setPicked] = React.useState<{ row: string; report?: string } | null>(null)
  const [editing, setEditing] = React.useState<ProjectReports | null>(null)
  const [reminding, setReminding] = React.useState(false)
  const detailRef = React.useRef<HTMLDivElement>(null)

  const rows = toRows(projects)
  const running = projects.filter((p) => !p.finished)
  const toRead = rows.reduce((n, r) => n + r.unread.length, 0)
  const late = rows.filter(isLate).length
  const row = rows.find((r) => r.key === picked?.row) ?? rows.find((r) => r.project.id === params.project) ?? rows[0]
  const report = row && (row.reports.find((r) => r.id === picked?.report) ?? row.unread.at(-1) ?? row.reports[0])

  function pick(next: { row: string; report?: string }) {
    setPicked(next)
    // On a narrow screen the report is below the list.
    if (window.innerWidth < 1280) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ block: 'start' }))
  }

  async function remind() {
    setReminding(true)
    try {
      const { reminded } = await post('/api/reports/remind', 'POST')
      if (reminded > 0) toast.success(reminded === 1 ? '1 reminder sent' : `${reminded} reminders sent`)
      else toast.info('You already reminded them today')
    } catch (err) {
      failed('Could not send the reminders', err)
    } finally {
      setReminding(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Progress reports"
        subtitle={`${toRead === 0 ? 'Nothing to read' : `${toRead} to read`}, ${late === 0 ? 'nobody is late' : late === 1 ? '1 student is late' : `${late} students are late`}`}
        actions={late > 0 && <Button variant="outline" disabled={reminding} onClick={remind}>{late === 1 ? 'Remind 1 student' : `Remind ${late} students`}</Button>}
      />
      <PageBody>
        {!row ? (
          <Empty title="No reports yet" description="Reports appear here when you supervise a project with students." />
        ) : (
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <ul className="divide-y-3 divide-foreground border-6 border-foreground bg-card">
              {rows.map((r) => {
                const active = r.key === row.key
                return (
                  <li key={r.key}>
                    <button type="button" aria-pressed={active} onClick={() => pick({ row: r.key })} className={cn('w-full p-4 text-left', active ? 'bg-primary text-primary-foreground' : 'hover:underline')}>
                      <Person name={r.student.name} avatar={r.student.avatar} detail={<>{rowDetail(r)}{running.length > 1 && <span className="block">{r.project.title}</span>}</>} />
                    </button>
                  </li>
                )
              })}
            </ul>
            <div ref={detailRef} className="flex min-w-0 scroll-mt-4 flex-col gap-6">
              {row.state.kind === 'open' && row.state.late && row.state.dueAt && (
                <Panel title={`${row.student.name} has not sent a report`} action={<Status tone="action">{daysLate(row.state.dueAt)}</Status>}>
                  <p className="text-[17px]">It was due on {longDay(row.state.dueAt)}.</p>
                  <Button variant="outline" className="w-fit" disabled={opening} onClick={() => messagePerson({ ...row.student, role: 'STUDENT' })}>Message</Button>
                </Panel>
              )}
              {report ? (
                <FeedbackPanel key={`${report.id}-${report.status}`} row={row} report={report} onDone={reload} />
              ) : (
                !isLate(row) && <Empty title="No report yet" description={`${row.student.name} has not sent a report for ${row.project.title}.`} />
              )}
              {row.reports.length > 1 && (
                <Panel title={`All reports from ${row.student.name}`}>
                  <ReportList key={row.key} reports={row.reports} reading>
                    {(r) => r.id !== report?.id && <button type="button" className="link min-h-11 w-fit" onClick={() => pick({ row: row.key, report: r.id })}>Open<span className="sr-only"> report {r.number}</span></button>}
                  </ReportList>
                </Panel>
              )}
            </div>
          </div>
        )}
        {running.length > 0 && (
          <Panel title="How often students report">
            <p className="text-[17px]">You choose this for each project. Students can always send a report, also when you have not chosen a date.</p>
            <BlockTable
              columns={[{ label: 'Project', width: '2fr' }, { label: 'How often', width: '1.4fr' }, { label: 'Due' }, { label: '', width: '120px' }]}
              rows={running.map((p) => ({
                key: p.id,
                cells: [
                  <strong key="t">{p.title}</strong>,
                  scheduleLabel(p.reportEvery, p.dueAt),
                  p.dueAt ? format(new Date(p.dueAt), 'EEE d MMM yyyy') : '',
                  <Button key="b" size="sm" variant={p.reportEvery ? 'outline' : 'default'} onClick={() => setEditing(p)}>{p.reportEvery ? 'Change' : 'Choose'}<span className="sr-only"> for {p.title}</span></Button>,
                ],
              }))}
            />
          </Panel>
        )}
      </PageBody>
      {editing && <ScheduleDialog project={editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </>
  )
}

export function ReportsView() {
  const { user, params } = useAppStore()
  const { data, error, refetch } = useFetch<{ projects: ProjectReports[] }>('/api/reports')
  if (!data) {
    return (
      <>
        <PageHeader title="Progress reports" />
        <PageBody>{error ? <Empty title="We could not load the reports" action={<Button onClick={refetch}>Try again</Button>} /> : <Loading rows={4} />}</PageBody>
      </>
    )
  }
  return user?.role === 'SUPERVISOR' ? (
    <SupervisorReportsScreen projects={data.projects} reload={refetch} />
  ) : (
    <StudentReportsScreen key={String(params.project ?? '')} projects={data.projects} reload={refetch} />
  )
}
