'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { messagePreview } from '@/lib/message-preview'
import { useMessagePerson } from '@/hooks/use-message-person'
import { BlockTable, Bubble, DateRow, Loading, PageBody, PageHeader, Panel, Person, Status, Steps, dateParts, type StatusTone, type StepState } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { ProposalReminderButton } from '@/components/proposal-reminder-button'
import { AdminView } from '@/components/views/admin'
import { daysUntil, dueLabel, shortWhen, timeRange } from '@/lib/dates'
import { LATE_DECISION_DAYS, sortWaitingFirst, waitingDays } from '@/lib/proposal-workflow'
import type { DeadlineItem } from '@/lib/project-deadlines'
import type { ProjectReports } from '@/lib/reports'
import { parseJson } from '@/lib/utils'

interface ProjectItem { id: string; title: string; status: string; deadline: string; supervisorName: string; teamType: string; deadlines: DeadlineItem[] }
interface ProposalItem {
  id: string; title: string; stage: string; studentName: string; studentAvatar: string | null
  supervisorId: string | null; supervisorName: string | null; submittedAt: string | null; changesDueAt: string | null; createdAt: string; updatedAt: string; reminderAt: string
}
interface MeetingItem { id: string; title: string; date: string; duration: number; location: string }
interface EventItem { id: string; title: string; type: string; start: string; isCompleted: boolean }
interface ConversationItem { id: string; title: string | null; participants: string; lastMessage: string | null; lastMessageAt: string | null; lastSenderId: string | null }

const DEADLINE_TYPES = ['PROJECT_DEADLINE', 'SUBMISSION_DEADLINE', 'DEFENSE']

const today = () => format(new Date(), 'EEEE d MMMM yyyy')
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

interface Deadline { key: string; title: string; date: string; kind: string; action?: string; open: () => void }

/** Unfinished project and calendar deadlines: late ones first, then the nearest. */
function useDeadlines(proposals: ProposalItem[] = [], reports: ProjectReports[] = []) {
  const { navigate } = useAppStore()
  const [range] = React.useState(() => {
    const from = new Date()
    from.setHours(0, 0, 0, 0)
    return `from=${from.toISOString()}&to=${new Date(from.getTime() + 365 * 86_400_000).toISOString()}`
  })
  const projects = useFetch<{ items: ProjectItem[] }>('/api/projects?mine=true')
  const events = useFetch<{ items: EventItem[] }>(`/api/calendar?${range}`)
  const items: Deadline[] = [
    ...proposals
      .filter((p) => p.stage === 'CHANGES_REQUESTED' && p.changesDueAt)
      .map((p) => ({ key: p.id, title: p.title, date: p.changesDueAt!, kind: 'Proposal changes', open: () => navigate('proposal-detail', { id: p.id }) })),
    ...(projects.data?.items ?? [])
      .filter((p) => p.status !== 'COMPLETED')
      .map((p) => ({ key: p.id, title: p.title, date: p.deadline, kind: 'Project deadline', open: () => navigate('project-detail', { id: p.id }) })),
    ...(projects.data?.items ?? []).filter((p) => p.status !== 'COMPLETED').flatMap((p) =>
      p.deadlines.filter((d) => !d.doneAt).map((d) => ({
        key: d.id, title: d.title, date: d.dueAt, kind: `Deadline for ${p.title}`, action: 'Open project',
        open: () => navigate('project-detail', { id: p.id, tab: 'deadlines' }),
      }))
    ),
    ...reports.flatMap((p) => {
      const state = p.students[0]?.state
      if (state?.kind !== 'open' || !state.dueAt) return []
      return [{ key: `report-${p.id}`, title: p.title, date: state.dueAt, kind: 'Progress report', open: () => navigate('reports', { project: p.id }) }]
    }),
    ...(events.data?.items ?? [])
      .filter((e) => DEADLINE_TYPES.includes(e.type) && !e.isCompleted)
      .map((e) => ({ key: e.id, title: e.title, date: e.start, kind: e.type === 'DEFENSE' ? 'Defense' : 'Deadline', open: () => navigate('calendar') })),
  ].sort((a, b) => +new Date(a.date) - +new Date(b.date))
  return { items, projects: projects.data?.items ?? [], loading: projects.loading || events.loading }
}

function useNextMeetings() {
  const { data, loading } = useFetch<{ items: MeetingItem[] }>('/api/meetings')
  const items = (data?.items ?? []).filter((m) => +new Date(m.date) + m.duration * 60_000 >= Date.now())
  return { items, loading }
}

function MeetingRows({ items, loading, count }: { items: MeetingItem[]; loading: boolean; count: number }) {
  const { user, navigate } = useAppStore()
  if (loading) return <Loading rows={2} />
  if (items.length === 0) {
    return (
      <>
        <p className="text-[17px]">You have no meetings coming up.</p>
        <Button variant="outline" className="w-fit" onClick={() => navigate('meetings')}>{user?.role === 'STUDENT' ? 'Ask for a meeting' : 'Plan a meeting'}</Button>
      </>
    )
  }
  return items.slice(0, count).map((m) => (
    <DateRow key={m.id} date={m.date} title={m.title} detail={`${timeRange(m.date, m.duration)}, ${m.location}`} onClick={() => navigate('meeting-detail', { id: m.id })} />
  ))
}

function MessagesPanel({ unansweredOnly }: { unansweredOnly?: boolean }) {
  const { user, navigate, openConversation } = useAppStore()
  const { data, loading } = useFetch<{ items: ConversationItem[] }>('/api/conversations')
  const items = (data?.items ?? [])
    .filter((c) => c.lastMessage && (!unansweredOnly || c.lastSenderId !== user?.id))
    .slice(0, 2)

  return (
    <Panel
      title={unansweredOnly ? 'Unanswered messages' : 'Messages'}
      action={<button className="link min-h-11" onClick={() => navigate('messages')}>Open all</button>}
    >
      {loading && <Loading rows={2} />}
      {!loading && items.length === 0 && (
        <p className="text-[17px]">{unansweredOnly ? 'You have answered every message.' : 'Messages with your supervisor and your team appear here.'}</p>
      )}
      {!loading && items.map((c) => {
        const people = parseJson<{ id: string; name: string }[]>(c.participants, [])
        const mine = c.lastSenderId === user?.id
        const other = c.title || people.find((p) => (mine ? p.id !== user?.id : p.id === c.lastSenderId))?.name || 'Message'
        return (
          <Bubble key={c.id} mine={mine} meta={`${mine ? `You to ${other}` : other}, ${shortWhen(c.lastMessageAt)}`} onClick={() => openConversation(c.id)}>
            {messagePreview(c.lastMessage!)}
          </Bubble>
        )
      })}
    </Panel>
  )
}

/* ---------- Student ---------- */

function NextDeadline({ item }: { item: Deadline }) {
  const { navigate } = useAppStore()
  const { day, monthLong } = dateParts(item.date)
  return (
    <section className="flex flex-col border-6 border-foreground bg-card lg:flex-row">
      <div className="flex shrink-0 flex-col items-center justify-center border-b-6 border-foreground bg-accent px-6 py-4 text-accent-foreground lg:min-w-[240px] lg:border-r-6 lg:border-b-0 xl:min-w-[313px]">
        <span className="number-date">{day}</span>
        <span className="display-s">{monthLong}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start justify-center gap-3 p-5 md:p-6">
        {daysUntil(item.date) < 0 ? <Status tone="action">{dueLabel(item.date)}</Status> : <p className="text-[17px] font-semibold">{dueLabel(item.date)}</p>}
        <h2 className="display-m break-words">{item.title}</h2>
        <p className="body-l">{item.kind}</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={item.open}>{item.action ? item.action : item.kind === 'Project deadline' ? 'Open project' : item.kind === 'Proposal changes' ? 'Make changes' : item.kind === 'Progress report' ? 'Write report' : 'Open calendar'}</Button>
          <Button variant="outline" onClick={() => navigate('calendar')}>See all deadlines</Button>
        </div>
      </div>
    </section>
  )
}

const STAGE: Record<string, { label: string; tone: StatusTone }> = {
  DRAFT: { label: 'Draft', tone: 'draft' },
  SUPERVISOR_REVIEW: { label: 'In review', tone: 'waiting' },
  CHANGES_REQUESTED: { label: 'Needs changes', tone: 'action' },
  APPROVED: { label: 'Approved', tone: 'good' },
  REJECTED: { label: 'Not approved', tone: 'action' },
}

function ProposalPanel({ p }: { p: ProposalItem }) {
  const { navigate } = useAppStore()
  const { messagePerson, opening } = useMessagePerson()
  const who = p.supervisorName ?? 'Your supervisor'
  const stage = STAGE[p.stage] ?? STAGE.DRAFT
  const days = waitingDays(p)
  const sent = p.stage !== 'DRAFT'
  const decided = p.stage === 'APPROVED' || p.stage === 'REJECTED'
  const changing = p.stage === 'CHANGES_REQUESTED'
  const text =
    changing ? `${who} asked for changes. ${p.changesDueAt ? `Send it again by ${format(new Date(p.changesDueAt), 'EEEE d MMMM')}.` : 'Open it to read them.'}`
      : p.stage === 'DRAFT' ? 'Your proposal is still a draft. Send it when it is ready.'
      : p.stage === 'APPROVED' ? `${who} approved your proposal.`
        : p.stage === 'REJECTED' ? `${who} did not approve this proposal. Open it to read why.`
          : days === 0 ? `${who} got your proposal today.` : `${who} has had your proposal for ${plural(days, 'day')}.`
  const state = (done: boolean, current: boolean): StepState => (done ? 'done' : current ? 'current' : 'next')

  return (
    <Panel title="Proposal" action={<Status tone={stage.tone}>{stage.label}</Status>}>
      <p className="body-l">{text}</p>
      <Steps
        steps={[
          { label: 'Written', detail: format(new Date(p.createdAt), 'EEE d MMM'), state: state(sent, !sent) },
          { label: 'Sent', detail: p.submittedAt ? format(new Date(p.submittedAt), 'EEE d MMM') : sent ? 'Done' : 'Not yet', state: state(sent, false) },
          { label: 'In review', detail: decided ? 'Done' : changing ? 'Changes needed' : !sent ? 'Not yet' : days === 0 ? 'Since today' : `${plural(days, 'day')} so far`, state: state(decided, sent && !decided) },
          { label: 'Decision', detail: decided ? stage.label : 'Not yet', state: decided ? (p.stage === 'APPROVED' ? 'done' : 'current') : 'next' },
        ]}
      />
      <div className="flex flex-wrap gap-3">
        <Button variant={changing ? 'default' : 'outline'} onClick={() => navigate('proposal-detail', { id: p.id })}>{changing ? 'Make changes' : 'Open proposal'}</Button>
        {p.stage === 'SUPERVISOR_REVIEW' && p.supervisorId && <ProposalReminderButton size="default" proposalId={p.id} availableAt={p.reminderAt} />}
        {p.supervisorId && p.supervisorName && (
          <Button
            variant="outline"
            disabled={opening}
            onClick={() => messagePerson({ id: p.supervisorId!, name: p.supervisorName!, role: 'SUPERVISOR' })}
          >
            Message supervisor
          </Button>
        )}
      </div>
    </Panel>
  )
}

function StudentDashboard() {
  const { navigate } = useAppStore()
  const { data, loading } = useFetch<{ items: ProposalItem[] }>('/api/proposals')
  const reports = useFetch<{ projects: ProjectReports[] }>('/api/reports')
  const deadlines = useDeadlines(data?.items, reports.data?.projects)
  const meetings = useNextMeetings()
  const proposal = data?.items[0]
  const firstDay = !loading && !deadlines.loading && !proposal && deadlines.projects.length === 0

  return (
    <>
      <PageHeader title="Dashboard" subtitle={today()} />
      <PageBody>
        {firstDay && (
          <section className="flex flex-col items-start gap-4 border-6 border-foreground bg-card p-5 md:p-10">
            <h2 className="display-m">Start with your proposal</h2>
            <p className="body-l max-w-[720px]">Write down the problem you want to solve and choose a supervisor.</p>
            <Button onClick={() => navigate('proposals')}>Write your proposal</Button>
          </section>
        )}
        {deadlines.loading || reports.loading ? <Loading rows={2} /> : deadlines.items[0] && <NextDeadline item={deadlines.items[0]} />}
        {loading ? <Loading rows={2} /> : proposal && <ProposalPanel p={proposal} />}
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <Panel title="Next meeting"><MeetingRows {...meetings} count={2} /></Panel>
          <MessagesPanel />
        </div>
      </PageBody>
    </>
  )
}

/* ---------- Supervisor ---------- */

function ReportsPanel() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ projects: ProjectReports[] }>('/api/reports')
  const students = data?.projects.flatMap((p) => p.students) ?? []
  const unread = students.reduce((n, s) => n + s.reports.filter((r) => r.status === 'PENDING').length, 0)
  const late = students.filter((s) => s.state.kind === 'open' && s.state.late).length
  return (
    <Panel title="Progress reports" action={<button className="link min-h-11" onClick={() => navigate('reports')}>Open all reports</button>}>
      {!data ? <Loading rows={1} /> : (
        <p className="body-l">
          {unread === 0 ? 'No reports are waiting for you.' : unread === 1 ? '1 report is waiting for you.' : `${unread} reports are waiting for you.`}
          {late > 0 && (late === 1 ? ' 1 student is late.' : ` ${late} students are late.`)}
        </p>
      )}
    </Panel>
  )
}

function SupervisorDashboard() {
  const { navigate } = useAppStore()
  const deadlines = useDeadlines()
  const meetings = useNextMeetings()
  const { data, loading } = useFetch<{ items: ProposalItem[] }>('/api/proposals')
  const waiting = sortWaitingFirst((data?.items ?? []).filter((p) => p.stage === 'SUPERVISOR_REVIEW'))

  return (
    <>
      <PageHeader title="Dashboard" subtitle={today()} />
      <PageBody>
        <Panel title="Waiting for you" action={<button className="link min-h-11" onClick={() => navigate('proposals')}>Open all proposals</button>}>
          {loading ? <Loading /> : waiting.length === 0 ? (
            <p className="body-l">No proposals are waiting for your decision.</p>
          ) : (
            <>
              <p className="body-l">
                {waiting.length === 1 ? '1 proposal needs a decision.' : `${waiting.length} proposals need a decision. The longest wait is at the top.`}
              </p>
              <BlockTable
                columns={[{ label: 'Project', width: '2.4fr' }, { label: 'Student', width: '1.4fr' }, { label: 'Waiting', width: '130px' }, { label: '', width: '120px' }]}
                rows={waiting.slice(0, 5).map((p) => {
                  const days = waitingDays(p)
                  return {
                    key: p.id,
                    cells: [
                      <span key="t" className="font-bold">{p.title}</span>,
                      <Person key="s" name={p.studentName} avatar={p.studentAvatar} />,
                      <Status key="w" tone={days >= LATE_DECISION_DAYS ? 'action' : 'waiting'}>{days === 0 ? 'Today' : plural(days, 'day')}</Status>,
                      <Button key="b" className="w-full" onClick={() => navigate('proposal-detail', { id: p.id })}>Review</Button>,
                    ],
                  }
                })}
              />
            </>
          )}
        </Panel>
        <ReportsPanel />
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <Panel title="Next deadlines">
            {deadlines.loading ? <Loading rows={2} /> : deadlines.items.length === 0 ? <p className="text-[17px]">No open deadlines.</p> : (
              deadlines.items.slice(0, 3).map((d) => <DateRow key={d.key} date={d.date} title={d.title} detail={`${d.kind}, ${dueLabel(d.date).toLowerCase()}`} onClick={d.open} />)
            )}
          </Panel>
          <MessagesPanel unansweredOnly />
        </div>
        <Panel title="Meetings">
          <div className="grid items-start gap-4 xl:grid-cols-2"><MeetingRows {...meetings} count={2} /></div>
        </Panel>
      </PageBody>
    </>
  )
}

export function DashboardView() {
  const role = useAppStore((s) => s.user?.role)
  if (role === 'ADMIN') return <AdminView />
  return role === 'SUPERVISOR' ? <SupervisorDashboard /> : <StudentDashboard />
}
