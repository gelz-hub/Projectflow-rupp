'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  FileText, Plus, Loader2, ClipboardList, AlertCircle,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui-shared'
import { ProposalReminderButton } from '@/components/proposal-reminder-button'
import { useFetch } from '@/hooks/use-fetch'
import { PROPOSAL_STAGE_COLORS, PROPOSAL_STAGE_LABELS, sortWaitingFirst, waitingLabel } from '@/lib/proposal-workflow'
import { formatDistanceToNow } from 'date-fns'

interface Proposal {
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
  createdAt: string
  updatedAt: string
}

interface SupervisorRow {
  id: string
  name: string
}

function NewProposalDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onCreated: () => void
}) {
  const { user } = useAppStore()
  const { data: supData } = useFetch<{ items: SupervisorRow[] }>(open ? '/api/users?role=SUPERVISOR' : null, [open])
  const [title, setTitle] = React.useState('')
  const [abstract, setAbstract] = React.useState('')
  const [supervisorId, setSupervisorId] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  React.useEffect(() => {
    if (!open) return
    setTitle(''); setAbstract(''); setSupervisorId(''); setErrors({})
  }, [open])

  const supervisors = supData?.items ?? []

  function validate() {
    const e: Record<string, string> = {}
    if (!title.trim() || title.trim().length < 5) e.title = 'Title must be at least 5 characters'
    if (!abstract.trim() || abstract.trim().length < 30) e.abstract = 'Abstract must be at least 30 characters'
    // A proposal can't be submitted for review without a supervisor
    // (the server rejects SUBMIT on a supervisor-less proposal) — catch it
    // here so a draft is never created in a state that can't move forward.
    if (!supervisorId) e.supervisorId = 'Choose a supervisor — a proposal can\'t be submitted for review without one'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSave() {
    if (!user) return
    if (!validate()) {
      toast.error('Please fix the highlighted fields')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          abstract: abstract.trim(),
          supervisorId: supervisorId || undefined,
          departmentId: user.departmentId,
          studentName: user.name,
          studentAvatar: user.avatar,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Request failed')
      toast.success('Draft created', { description: 'Continue editing it, then submit when ready.' })
      onOpenChange(false)
      onCreated()
    } catch (err) {
      toast.error('Failed to create draft', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New proposal draft</DialogTitle>
          <DialogDescription>Start a draft — you can keep editing, upload a file, and submit it for review when ready.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="np-title">Title</Label>
            <Input id="np-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="An Intelligent Khmer OCR Pipeline for Legal Documents" aria-invalid={!!errors.title} />
            {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="np-abstract">Abstract</Label>
            <Textarea id="np-abstract" value={abstract} onChange={(e) => setAbstract(e.target.value)} rows={5} placeholder="Summarize the problem, approach, and expected outcome…" aria-invalid={!!errors.abstract} />
            {errors.abstract && <p className="text-xs text-destructive">{errors.abstract}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="np-supervisor">Supervisor</Label>
            <Select value={supervisorId || '__none'} onValueChange={(v) => setSupervisorId(v === '__none' ? '' : v)}>
              <SelectTrigger id="np-supervisor" className="w-full" aria-invalid={!!errors.supervisorId}><SelectValue placeholder="Choose a supervisor" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none" disabled>Choose a supervisor</SelectItem>
                {supervisors.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.supervisorId && <p className="text-xs text-destructive">{errors.supervisorId}</p>}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <><Loader2 className="size-4 animate-spin" /> Creating…</> : <><Plus className="size-4" /> Create draft</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ProposalsView() {
  const { user, navigate } = useAppStore()
  const [newOpen, setNewOpen] = React.useState(false)

  const queryUrl = React.useMemo(() => {
    if (!user) return null
    if (user.role === 'STUDENT') return `/api/proposals?studentId=${user.id}`
    if (user.role === 'SUPERVISOR') return `/api/proposals?supervisorId=${user.id}`
    return '/api/proposals'
  }, [user])

  const { data, loading, error, refetch } = useFetch<{ items: Proposal[] }>(queryUrl, [queryUrl])
  const isStudent = user?.role === 'STUDENT'
  const isAdmin = user?.role === 'ADMIN'
  const items = isStudent ? data?.items ?? [] : sortWaitingFirst(data?.items ?? [])

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <ClipboardList className="h-3.5 w-3.5 text-primary" />
          <span>Proposal workflow</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="saas-page-title">Proposals</h1>
            <p className="mt-2 text-muted-foreground max-w-2xl">
              {isStudent
                ? 'Draft, edit, and submit your project proposal. Your supervisor makes the decision.'
                : isAdmin
                  ? 'Supervisors approve proposals. You can see them and send reminders.'
                  : 'Only you can approve these proposals. The longest wait is at the top.'}
            </p>
          </div>
          {isStudent && (
            <Button onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4 mr-1" /> New proposal
            </Button>
          )}
        </div>
      </motion.div>

      <div className="mt-8 space-y-3">
        {loading && Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}><CardContent className="p-4"><div className="h-16 animate-shimmer rounded" /></CardContent></Card>
        ))}

        {!loading && error && (
          <Card className="border-destructive/30">
            <CardContent className="p-6 flex items-center gap-3 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <div>
                <div className="font-medium text-sm">Couldn&apos;t load proposals</div>
                <div className="text-xs text-muted-foreground mt-0.5">Check your connection and try again.</div>
              </div>
              <Button size="sm" variant="outline" className="ml-auto" onClick={() => refetch()}>Retry</Button>
            </CardContent>
          </Card>
        )}

        {!loading && !error && items.length === 0 && (
          <EmptyState
            title={isStudent || isAdmin ? 'No proposals yet' : 'Nothing to review'}
            description={isStudent ? 'Start a new proposal draft to get going.' : isAdmin ? 'Proposals will appear here once students create them.' : 'No student has sent you a proposal yet.'}
            icon={<FileText className="h-16 w-16" />}
          />
        )}

        {items.map((item, i) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.25 }}
          >
            <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('proposal-detail', { id: item.id })}>
              <CardContent className="p-4 flex flex-wrap items-start gap-3">
                <Avatar className="h-10 w-10 shrink-0">
                  <AvatarImage src={item.studentAvatar || undefined} />
                  <AvatarFallback>{item.studentName[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0 basis-48">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <Badge className={PROPOSAL_STAGE_COLORS[item.stage] || 'bg-muted text-muted-foreground'}>{PROPOSAL_STAGE_LABELS[item.stage] || item.stage}</Badge>
                    {item.stage === 'SUPERVISOR_REVIEW' && <Badge variant="outline">{waitingLabel(item)}</Badge>}
                  </div>
                  <div className="font-medium text-sm truncate">{item.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {item.studentName}{user?.role !== 'SUPERVISOR' && item.supervisorName ? ` · supervisor ${item.supervisorName}` : ''} · updated {formatDistanceToNow(new Date(item.updatedAt), { addSuffix: true })}
                  </div>
                </div>
                {isAdmin && item.stage === 'SUPERVISOR_REVIEW' && <ProposalReminderButton proposalId={item.id} />}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <NewProposalDialog open={newOpen} onOpenChange={setNewOpen} onCreated={refetch} />
    </div>
  )
}
