'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { useMessagePerson } from '@/hooks/use-message-person'
import { BlockTable, BlockTabs, Empty, Field, Loading, PageBody, PageHeader, Panel, Person, Steps, dateParts, type StepState } from '@/components/blocks'
import { AttachmentField, AttachmentRow, splitAttachment, type UploadedFile } from '@/components/attachment'
import { PeoplePicker, type PickedPerson } from '@/components/people-picker'
import { TeamSetupFields, teamPayload, type TeamDraft } from '@/components/project/team-setup-fields'
import { ProposalReminderButton } from '@/components/proposal-reminder-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ProposalStatus, WaitingTime, type Proposal } from '@/components/views/proposals'
import { parseLink } from '@/lib/attachments'
import { dayFromNow, shortWhen } from '@/lib/dates'
import { PROPOSAL_ACTION_LABELS, STUDENT_REMINDER_DAYS, canEditProposal, nextStudentReminder, proposalVersions } from '@/lib/proposal-workflow'
import { teamSetupProblem, type Member, type ScoringMode, type TeamSetup, type TeamType } from '@/lib/scoring'

/** The project this proposal belongs to, once there is one. */
interface LinkedProject { id: string; title: string; teamType: TeamType; scoringMode: ScoringMode; members: Member[] }
interface ProposalReview { id: string; action: string; reviewerName: string; comment: string | null; createdAt: string }
interface ProposalData { item: Proposal; project: LinkedProject | null; teammates: Member[]; reviews: ProposalReview[] }

const longDate = (value: string) => {
  const d = dateParts(value)
  return `${d.day} ${d.monthLong} ${d.year}`
}

const dayAndDate = (value: string) => {
  const d = dateParts(value)
  return `${d.weekday} ${d.day} ${d.monthLong}`
}

async function send(id: string, method: 'PUT' | 'PATCH', body: object) {
  const res = await fetch(`/api/proposals/${id}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json?.error)
}
const failed = (title: string, err: unknown) => toast.error(title, { description: err instanceof Error ? err.message : undefined })

function ProposalSteps({ proposal }: { proposal: Proposal }) {
  const { stage } = proposal
  const decided = stage === 'APPROVED' || stage === 'REJECTED'
  const state = (step: number): StepState => {
    const now = decided ? 3 : canEditProposal(stage) ? 0 : 1
    return step < now ? 'done' : step === now ? 'current' : 'next'
  }
  return (
    <Steps
      steps={[
        { label: stage === 'CHANGES_REQUESTED' ? 'Make changes' : 'Write', detail: stage === 'DRAFT' ? 'Not sent yet' : stage === 'CHANGES_REQUESTED' ? 'The student sends it again' : 'Done', state: state(0) },
        { label: 'Supervisor reads it', detail: proposal.submittedAt ? `${stage === 'CHANGES_REQUESTED' ? 'Last sent' : 'Sent'} ${longDate(proposal.submittedAt)}` : 'After it is sent', state: state(1) },
        {
          label: stage === 'APPROVED' ? 'Approved' : stage === 'REJECTED' ? 'Not approved' : 'Decision',
          detail: decided ? 'The decision is final' : 'The supervisor decides',
          state: stage === 'REJECTED' ? 'current' : state(2),
        },
      ]}
    />
  )
}

function FileLink({ proposal }: { proposal: Proposal }) {
  return proposal.fileUrl ? <AttachmentRow url={proposal.fileUrl} name={proposal.fileName} /> : <p className="text-[17px]">No file added.</p>
}

/* ---------- Student: write and send ---------- */

function DraftEditor({ proposal, teammates, teammatesChanged, untouched, reload }: { proposal: Proposal; teammates: PickedPerson[]; teammatesChanged: boolean; untouched: boolean; reload: () => void }) {
  const again = proposal.stage === 'CHANGES_REQUESTED'
  const { messagePerson, opening } = useMessagePerson()
  const [title, setTitle] = React.useState(proposal.title)
  const [abstract, setAbstract] = React.useState(proposal.abstract)
  const [busy, setBusy] = React.useState<'save' | 'send' | null>(null)
  const saved = splitAttachment(proposal.fileUrl, proposal.fileName)
  const [link, setLink] = React.useState(saved.link)

  const edited = teammatesChanged || title !== proposal.title || abstract !== proposal.abstract || (!saved.file && (parseLink(link) ?? link.trim()) !== saved.link)
  const same = untouched && !edited
  const words = { title, abstract, teammateIds: teammates.map((t) => t.id), ...(!saved.file && { fileUrl: link }) }

  async function ask() {
    setBusy('save')
    try {
      // Opening the chat leaves this page, so keep what is written first.
      if (edited) await send(proposal.id, 'PUT', words)
      await messagePerson({ id: proposal.supervisorId!, name: proposal.supervisorName ?? 'Supervisor', role: 'SUPERVISOR' })
    } catch (err) {
      failed('Could not save your changes', err)
    } finally {
      setBusy(null)
    }
  }

  async function save(andSend: boolean) {
    if (!title.trim() || (andSend && !abstract.trim())) {
      toast.error(title.trim() ? 'Write what you want to make' : 'Write a title')
      return
    }
    setBusy(andSend ? 'send' : 'save')
    try {
      // Sending also saves, so the supervisor always reads the newest words.
      await send(proposal.id, 'PUT', words)
      if (andSend) await send(proposal.id, 'PATCH', { action: 'SUBMIT' })
      toast.success(andSend ? (again ? 'Sent to your supervisor again' : 'Sent to your supervisor') : 'Draft saved')
      reload()
    } catch (err) {
      failed(andSend ? 'Could not send the proposal' : 'Could not save the draft', err)
    } finally {
      setBusy(null)
    }
  }

  /** An uploaded file is saved right away. A link is saved with the text. */
  async function changeFile(next: UploadedFile | null) {
    setBusy('save')
    try {
      await send(proposal.id, 'PUT', { fileUrl: next?.url ?? '', fileName: next?.name })
      setLink('')
      toast.success(next ? 'File added' : 'File removed')
      reload()
    } catch (err) {
      failed('Could not save the file', err)
    } finally {
      setBusy(null)
    }
  }

  return (
    <Panel title={again ? 'Edit and send again' : 'Your proposal'}>
      <Field id="pd-title" label="Title"><Input id="pd-title" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field id="pd-abstract" label="What do you want to make, and for whom?">
        <Textarea id="pd-abstract" rows={10} value={abstract} onChange={(e) => setAbstract(e.target.value)} />
      </Field>
      <AttachmentField id="pd-link" link={link} onLink={setLink} file={saved.file} onFile={changeFile} disabled={busy !== null} />
      <div className="flex flex-wrap gap-3">
        <Button disabled={busy !== null} onClick={() => save(true)}>{busy === 'send' ? 'Sending…' : again ? 'Send again' : 'Send to supervisor'}</Button>
        <Button variant="outline" disabled={busy !== null} onClick={() => save(false)}>{busy === 'save' ? 'Saving…' : 'Save draft'}</Button>
        {again && proposal.supervisorId && <Button variant="outline" disabled={busy !== null || opening} onClick={ask}>Ask a question</Button>}
      </div>
      {again && same && <p className="text-[15px] font-bold">You have not changed anything yet.</p>}
      <p className="text-[15px]">{again ? 'You can change it until you send it again.' : 'After you send it, you can only change it if your supervisor asks for changes.'}</p>
    </Panel>
  )
}

/* ---------- Supervisor: decide ---------- */

function DecisionPanel({ proposal, project, teammates, reload }: { proposal: Proposal; project: LinkedProject | null; teammates: Member[]; reload: () => void }) {
  const owner = { id: proposal.studentId, name: proposal.studentName, avatar: proposal.studentAvatar }
  const [choice, setChoice] = React.useState<'APPROVE' | 'CHANGES' | 'REJECT'>('APPROVE')
  const [team, setTeam] = React.useState<TeamDraft>({ teamType: null, scoringMode: null, members: [owner, ...teammates] })
  const [deadline, setDeadline] = React.useState('')
  const [changesDue, setChangesDue] = React.useState(() => dayFromNow(7))
  const [comment, setComment] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const approving = choice === 'APPROVE'
  const changing = choice === 'CHANGES'

  async function decide() {
    const setup = teamPayload(team)
    if (approving) {
      const problem = teamSetupProblem(setup as Partial<TeamSetup>) ?? (!project && !deadline ? 'Choose the project deadline' : null)
      if (problem) {
        toast.error(problem)
        return
      }
    }
    if (changing && (!comment.trim() || !changesDue)) {
      toast.error(comment.trim() ? 'Choose the day to send it again by' : 'Write what the student should change')
      return
    }
    setBusy(true)
    try {
      await send(proposal.id, 'PATCH', {
        action: approving ? 'SUPERVISOR_APPROVE' : changing ? 'SUPERVISOR_REQUEST_CHANGES' : 'SUPERVISOR_REJECT',
        comment: comment.trim() || undefined,
        ...(approving && { team: setup, deadline: project ? undefined : deadline }),
        ...(changing && { changesDue }),
      })
      toast.success(approving ? 'Proposal approved' : changing ? 'Sent back for changes' : 'Decision sent', { description: `${proposal.studentName} gets a notification.` })
      reload()
    } catch (err) {
      failed('Could not save your decision', err)
      // It may be decided already, in another window.
      reload()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title="Your decision">
      <BlockTabs label="Your decision" value={choice} onChange={setChoice} options={[{ value: 'APPROVE', label: 'Approve' }, { value: 'CHANGES', label: 'Ask for changes' }]} />
      {choice === 'REJECT' && <p className="text-[17px] font-bold">You are closing this proposal. The student has to start a new one.</p>}
      {approving && (
        <>
          <TeamSetupFields value={team} onChange={setTeam} owner={owner} />
          {!project && (
            <Field id="pd-deadline" label="Project deadline"><Input id="pd-deadline" type="date" min={dayFromNow(1)} value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
          )}
        </>
      )}
      <Field id="pd-comment" label={approving ? 'Message to the student (optional)' : changing ? 'What should change?' : 'Tell the student why'}>
        <Textarea id="pd-comment" rows={4} value={comment} onChange={(e) => setComment(e.target.value)} />
      </Field>
      {changing && (
        <Field id="pd-changes-due" label="Send again by">
          <Input id="pd-changes-due" type="date" min={dayFromNow(1)} value={changesDue} onChange={(e) => setChangesDue(e.target.value)} />
        </Field>
      )}
      <Button variant={approving ? 'green' : 'default'} className="w-fit" disabled={busy} onClick={decide}>
        {busy ? 'Saving…' : approving ? 'Approve proposal' : changing ? 'Send to student' : 'Do not approve'}
      </Button>
      <p className="text-[15px]">
        {changing ? 'The student edits this proposal and sends it to you again.' : 'Your decision is final and the student is told right away.'}
        {approving && ' You can change the team and the scoring later.'}
      </p>
      {choice !== 'REJECT' && <button type="button" className="link min-h-11 w-fit text-left" disabled={busy} onClick={() => setChoice('REJECT')}>Do not approve this proposal</button>}
    </Panel>
  )
}

/* ---------- Screen ---------- */

export function ProposalDetailView() {
  const { user, params, navigate } = useAppStore()
  const { messagePerson, opening } = useMessagePerson()
  const id = params.id
  const { data, loading, error, refetch } = useFetch<ProposalData>(id ? `/api/proposals/${id}` : null, [id])
  // The student's choice until it is saved together with the text.
  const [picked, setPicked] = React.useState<{ proposalId: string; people: PickedPerson[] } | null>(null)

  if (!data || data.item.id !== id) {
    return (
      <>
        <PageHeader title="Proposal" />
        <PageBody>
          {loading && !error ? (
            <Loading rows={4} />
          ) : (
            <Empty title="We could not open this proposal" description="It may be deleted, or it belongs to somebody else." action={<Button onClick={() => navigate('proposals')}>See all proposals</Button>} />
          )}
        </PageBody>
      </>
    )
  }

  const { item: proposal, project, teammates, reviews } = data
  const suggested = picked?.proposalId === proposal.id ? picked.people : teammates
  const mine = user?.id === proposal.studentId
  const waiting = proposal.stage === 'SUPERVISOR_REVIEW'
  const writing = mine && canEditProposal(proposal.stage)
  const request = proposal.stage === 'CHANGES_REQUESTED' ? reviews.filter((r) => r.action === 'SUPERVISOR_REQUEST_CHANGES').at(-1) : undefined
  const versions = proposalVersions(proposal.stage, reviews)
  const reminderAt = nextStudentReminder(proposal, reviews.filter((r) => r.action === 'STUDENT_REMIND').at(-1)?.createdAt).toISOString()
  const deciding = user?.role === 'SUPERVISOR' && waiting && proposal.supervisorId === user.id
  const supervisor = proposal.supervisorId ? { id: proposal.supervisorId, name: proposal.supervisorName ?? 'Supervisor', role: 'SUPERVISOR' } : null

  return (
    <>
      <PageHeader
        title={proposal.title}
        subtitle={request ? `${mine ? 'Your supervisor' : request.reviewerName} asked for changes on ${dayAndDate(request.createdAt)}` : `By ${proposal.studentName}, ${proposal.submittedAt ? `sent on ${longDate(proposal.submittedAt)}` : 'not sent yet'}`}
        actions={
          <>
            <ProposalStatus stage={proposal.stage} />
            {project && <Button onClick={() => navigate('project-detail', { id: project.id })}>Open project</Button>}
          </>
        }
      />
      <PageBody>
        {request && (
          <section className="flex min-w-0 flex-col gap-3 border-6 border-foreground bg-accent p-5 text-accent-foreground md:p-6">
            <h2 className="display-s break-words">What {request.reviewerName} asked for</h2>
            <p className="body-l break-words whitespace-pre-wrap">{request.comment}</p>
            {proposal.changesDueAt && <p className="text-[17px] font-bold">{mine ? 'Send your changes by' : 'Changes are due by'} {dayAndDate(proposal.changesDueAt)}</p>}
          </section>
        )}
        <ProposalSteps proposal={proposal} />
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            {writing ? (
              <DraftEditor
                key={proposal.id}
                proposal={proposal}
                teammates={suggested}
                teammatesChanged={suggested.map((t) => t.id).sort().join() !== teammates.map((t) => t.id).sort().join()}
                // Asking for changes is the last write until the student saves something.
                untouched={!!request && +new Date(proposal.updatedAt) <= +new Date(request.createdAt)}
                reload={refetch}
              />
            ) : (
              <>
                <Panel title="The idea"><p className="text-[17px] whitespace-pre-wrap">{proposal.abstract}</p></Panel>
                <Panel title="File"><FileLink proposal={proposal} /></Panel>
                {teammates.length > 0 && (
                  <Panel title="Suggested teammates">
                    <div className="flex flex-wrap gap-x-6 gap-y-3">
                      {teammates.map((t) => <Person key={t.id} name={t.name} avatar={t.avatar} onClick={() => navigate('student-profile', { id: t.id })} />)}
                    </div>
                  </Panel>
                )}
              </>
            )}
            {reviews.some((r) => r.action === 'SUPERVISOR_REQUEST_CHANGES') && (
              <Panel title="History">
                <BlockTable
                  columns={[{ label: 'Version', width: '2fr' }, { label: 'Sent' }, { label: 'Result', width: '250px' }]}
                  rows={versions.map((v) => ({
                    key: String(v.number),
                    cells: [<strong key="v">Version {v.number}</strong>, v.sentAt ? shortWhen(v.sentAt) : 'Not sent yet', <ProposalStatus key="s" stage={v.stage} />],
                  }))}
                />
              </Panel>
            )}
            {reviews.length > 0 && (
              <Panel title="What happened">
                <ol className="divide-y-3 divide-foreground border-y-3 border-foreground">
                  {reviews.map((r) => (
                    <li key={r.id} className="flex flex-col gap-1 py-4">
                      <p className="text-[17px] font-bold">{PROPOSAL_ACTION_LABELS[r.action] ?? r.action}</p>
                      <p className="text-[15px]">{r.reviewerName}, {longDate(r.createdAt)} at {dateParts(r.createdAt).time}</p>
                      {r.comment && <p className="mt-1 text-[17px] whitespace-pre-wrap">{r.comment}</p>}
                    </li>
                  ))}
                </ol>
              </Panel>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            {deciding && <DecisionPanel key={proposal.id} proposal={proposal} project={project} teammates={teammates} reload={refetch} />}
            {writing && (
              <Panel title="Team or solo?">
                <p className="text-[17px]">Your supervisor decides this when they approve the proposal. You can suggest teammates here. They are saved with your proposal.</p>
                <PeoplePicker label="Suggest teammates (optional)" value={suggested} onChange={(people) => setPicked({ proposalId: proposal.id, people })} />
              </Panel>
            )}
            {!mine && (
              <Panel title="Student">
                <Person name={proposal.studentName} avatar={proposal.studentAvatar} onClick={() => navigate('student-profile', { id: proposal.studentId })} />
                <Button variant="outline" className="w-fit" disabled={opening} onClick={() => messagePerson({ id: proposal.studentId, name: proposal.studentName, avatar: proposal.studentAvatar, role: 'STUDENT' })}>Message</Button>
              </Panel>
            )}
            {!deciding && (
              <Panel title={waiting ? 'Waiting for' : 'Supervisor'} action={waiting && <WaitingTime proposal={proposal} />}>
                {supervisor ? (
                  <>
                    <Person name={supervisor.name} onClick={() => navigate('student-profile', { id: supervisor.id })} />
                    <div className="flex flex-wrap gap-3">
                      {supervisor.id !== user?.id && <Button variant="outline" disabled={opening} onClick={() => messagePerson(supervisor)}>Message</Button>}
                      {(mine || user?.role === 'ADMIN') && waiting && (
                        <ProposalReminderButton key={reminderAt} size="default" proposalId={proposal.id} availableAt={mine ? reminderAt : null} onSent={refetch} />
                      )}
                    </div>
                    {mine && waiting && (
                      <p className="text-[15px]">
                        {+new Date(reminderAt) > Date.now()
                          ? `You can send a reminder from ${dayAndDate(reminderAt)} at ${dateParts(reminderAt).time}.`
                          : `You can send one reminder every ${STUDENT_REMINDER_DAYS} days.`}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-[17px]">No supervisor chosen yet.</p>
                )}
              </Panel>
            )}
            {project && (
              <Panel title={project.teamType === 'TEAM' ? 'Team' : 'Works alone'}>
                {project.members.map((m) => <Person key={m.id} name={m.name} avatar={m.avatar} onClick={() => navigate('student-profile', { id: m.id })} />)}
              </Panel>
            )}
          </div>
        </div>
      </PageBody>
    </>
  )
}
