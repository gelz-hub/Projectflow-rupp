'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { BlockTable, BlockTabs, Empty, Field, Loading, PageBody, PageHeader, Panel, Status } from '@/components/blocks'
import { ProposalReminderButton } from '@/components/proposal-reminder-button'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { dueLabel, shortWhen } from '@/lib/dates'
import { LATE_DECISION_DAYS, PROPOSAL_STAGE_LABELS, PROPOSAL_STAGE_TONES, canEditProposal, sortWaitingFirst, waitingDays } from '@/lib/proposal-workflow'

export interface Proposal {
  id: string
  studentId: string
  studentName: string
  studentAvatar: string | null
  title: string
  abstract: string
  supervisorId: string | null
  supervisorName: string | null
  fileUrl: string | null
  fileName: string | null
  stage: string
  submittedAt: string | null
  changesDueAt: string | null
  createdAt: string
  updatedAt: string
}

export function ProposalStatus({ stage }: { stage: string }) {
  return <Status tone={PROPOSAL_STAGE_TONES[stage]}>{PROPOSAL_STAGE_LABELS[stage] ?? stage}</Status>
}

/** How long a supervisor has had it. Black once the decision is late. */
export function WaitingTime({ proposal }: { proposal: Proposal }) {
  const days = waitingDays(proposal)
  const text = days === 0 ? 'Since today' : `${days} ${days === 1 ? 'day' : 'days'}`
  return <Status tone={days >= LATE_DECISION_DAYS ? 'action' : 'waiting'}>{text}</Status>
}

/* ---------- New proposal ---------- */

function NewProposalDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string | undefined) => void }) {
  const { user } = useAppStore()
  const { data } = useFetch<{ items: { id: string; name: string }[] }>('/api/users?role=SUPERVISOR')
  const [title, setTitle] = React.useState('')
  const [abstract, setAbstract] = React.useState('')
  const [supervisorId, setSupervisorId] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [errors, setErrors] = React.useState<{ title?: string; abstract?: string; supervisorId?: string }>({})

  async function save() {
    if (!user) return
    const found = {
      title: title.trim().length < 5 ? 'Write a title of at least 5 letters' : undefined,
      abstract: abstract.trim().length < 30 ? 'Write at least 30 letters about your idea' : undefined,
      // The server refuses to send a proposal without a supervisor, so ask now.
      supervisorId: supervisorId ? undefined : 'Choose a supervisor',
    }
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    setSaving(true)
    try {
      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          abstract: abstract.trim(),
          supervisorId,
          departmentId: user.departmentId,
          studentName: user.name,
          studentAvatar: user.avatar,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error)
      toast.success('Draft saved', { description: 'Your supervisor sees it after you send it.' })
      onCreated(json?.item?.id)
    } catch (err) {
      toast.error('Could not save the draft', { description: err instanceof Error ? err.message : undefined })
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New proposal</DialogTitle>
          <DialogDescription>Save a draft first. You can change it and add a file before you send it.</DialogDescription>
        </DialogHeader>
        <Field id="np-title" label="Title" error={errors.title}>
          <Input id="np-title" value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title} />
        </Field>
        <Field id="np-abstract" label="What do you want to make, and for whom?" error={errors.abstract}>
          <Textarea id="np-abstract" rows={6} value={abstract} onChange={(e) => setAbstract(e.target.value)} aria-invalid={!!errors.abstract} />
        </Field>
        <Field id="np-supervisor" label="Supervisor" error={errors.supervisorId}>
          <Select value={supervisorId} onValueChange={setSupervisorId}>
            <SelectTrigger id="np-supervisor" className="w-full" aria-invalid={!!errors.supervisorId}><SelectValue placeholder="Choose a supervisor" /></SelectTrigger>
            <SelectContent>{(data?.items ?? []).map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save draft'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The written ProjectFlow proposal as a Word file, made by the server. */
function DownloadProposalButton() {
  const [loading, setLoading] = React.useState(false)
  async function download() {
    setLoading(true)
    try {
      const res = await fetch('/api/proposals/generate')
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error)
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url
      a.download = 'RUPP_ProjectFlow_Proposal.docx'
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Proposal downloaded')
    } catch (err) {
      toast.error('Could not make the document', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setLoading(false)
    }
  }
  return <Button variant="outline" onClick={download} disabled={loading}>{loading ? 'Making the document…' : 'Download as Word'}</Button>
}

/* ---------- Screens ---------- */

function StudentProposals({ items, onNew }: { items: Proposal[]; onNew: () => void }) {
  const { navigate } = useAppStore()
  if (items.length === 0) {
    return <Empty title="No proposal yet" description="Write what you want to make. Your supervisor reads it and decides." action={<Button onClick={onNew}>Write a proposal</Button>} />
  }
  return items.map((p) => (
    <Panel key={p.id} title={p.title} action={<ProposalStatus stage={p.stage} />}>
      <p className="line-clamp-3 max-w-[900px] text-[17px]">{p.abstract}</p>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-[17px]">
          <strong>{p.supervisorName ?? 'No supervisor yet'}</strong>, {p.stage === 'DRAFT' ? `last changed ${shortWhen(p.updatedAt)}` : p.stage === 'CHANGES_REQUESTED' ? `asked for changes${p.changesDueAt ? `, ${dueLabel(p.changesDueAt).toLowerCase()}` : ''}` : `sent ${shortWhen(p.submittedAt ?? p.createdAt)}`}
        </p>
        <Button variant={canEditProposal(p.stage) ? 'default' : 'outline'} onClick={() => navigate('proposal-detail', { id: p.id })}>
          {p.stage === 'DRAFT' ? 'Continue writing' : p.stage === 'CHANGES_REQUESTED' ? 'Make changes' : 'Open proposal'}
        </Button>
      </div>
    </Panel>
  ))
}

const STAGES = [
  { value: 'SUPERVISOR_REVIEW', label: 'To review' },
  { value: 'CHANGES_REQUESTED', label: 'Needs changes' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Not approved' },
  { value: 'DRAFT', label: 'Drafts' },
]

function ProposalList({ items, admin }: { items: Proposal[]; admin: boolean }) {
  const { navigate } = useAppStore()
  const [stage, setStage] = React.useState('SUPERVISOR_REVIEW')
  const waiting = stage === 'SUPERVISOR_REVIEW'
  const shown = sortWaitingFirst(items.filter((p) => p.stage === stage))
  const open = (p: Proposal) => navigate('proposal-detail', { id: p.id })

  return (
    <>
      <BlockTabs
        label="Show proposals"
        value={stage}
        onChange={setStage}
        options={STAGES.map((s) => ({ ...s, label: admin && s.value === 'SUPERVISOR_REVIEW' ? 'Waiting' : s.label, count: items.filter((p) => p.stage === s.value).length }))}
      />
      {shown.length === 0 ? (
        <Empty title={waiting ? 'Nothing is waiting' : 'Nothing here'} description={waiting ? 'New proposals appear here when students send them.' : undefined} />
      ) : (
        <BlockTable
          columns={[
            { label: 'Project', width: '3fr' },
            { label: 'Student', width: '1.6fr' },
            ...(admin ? [{ label: 'Supervisor', width: '1.6fr' }] : []),
            { label: stage === 'DRAFT' ? 'Changed' : 'Sent' },
            ...(waiting ? [{ label: 'Waiting', width: '1.2fr' }] : []),
            { label: '', width: waiting && admin ? '180px' : '110px' },
          ]}
          rows={shown.map((p) => ({
            key: p.id,
            cells: [
              <button key="t" className="text-left font-bold hover:underline" onClick={() => open(p)}>{p.title}</button>,
              p.studentName,
              ...(admin ? [p.supervisorName ?? 'Nobody yet'] : []),
              shortWhen(stage === 'DRAFT' ? p.updatedAt : p.submittedAt ?? p.createdAt),
              ...(waiting ? [<WaitingTime key="w" proposal={p} />] : []),
              waiting && admin ? (
                <ProposalReminderButton key="a" proposalId={p.id} />
              ) : (
                <Button key="a" size="sm" variant={waiting ? 'default' : 'outline'} onClick={() => open(p)}>{waiting ? 'Review' : 'Open'}</Button>
              ),
            ],
          }))}
        />
      )}
    </>
  )
}

export function ProposalsView() {
  const { user, navigate } = useAppStore()
  // The server only returns the proposals this person may see.
  const { data, error, refetch } = useFetch<{ items: Proposal[] }>(user ? '/api/proposals' : null, [user?.id])
  const [writing, setWriting] = React.useState(false)
  const student = user?.role === 'STUDENT'
  const admin = user?.role === 'ADMIN'

  return (
    <>
      <PageHeader
        title={student ? 'Proposal' : admin ? 'Proposals' : 'Proposal Reviews'}
        subtitle={
          student
            ? 'Write your idea and send it. Your supervisor decides.'
            : admin
              ? 'Supervisors approve proposals. You can read them and send reminders.'
              : 'Only you can approve these proposals'
        }
        actions={
          student && (
            <>
              <DownloadProposalButton />
              <Button onClick={() => setWriting(true)}>New proposal</Button>
            </>
          )
        }
      />
      <PageBody>
        {error ? (
          <Empty title="We could not load the proposals" action={<Button onClick={refetch}>Try again</Button>} />
        ) : !data ? (
          <Loading />
        ) : student ? (
          <StudentProposals items={data.items} onNew={() => setWriting(true)} />
        ) : (
          <ProposalList items={data.items} admin={admin} />
        )}
      </PageBody>
      {writing && (
        <NewProposalDialog
          onClose={() => setWriting(false)}
          onCreated={(id) => {
            setWriting(false)
            if (id) navigate('proposal-detail', { id })
            else refetch()
          }}
        />
      )}
    </>
  )
}
