'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  FileText, Loader2, CheckCircle2, XCircle, Send, Upload, Paperclip,
  ArrowLeft, AlertCircle, Clock, FolderKanban,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { EmptyState } from '@/components/ui-shared'
import { ProposalReminderButton } from '@/components/proposal-reminder-button'
import { TeamSetupFields, teamPayload, type TeamDraft } from '@/components/project/team-setup-fields'
import { useFetch } from '@/hooks/use-fetch'
import { teamSetupProblem, type Member, type ScoringMode, type TeamSetup, type TeamType } from '@/lib/scoring'
import { PROPOSAL_ACTION_LABELS, PROPOSAL_STAGE_COLORS, PROPOSAL_STAGE_LABELS, waitingLabel } from '@/lib/proposal-workflow'
import { format, formatDistanceToNow } from 'date-fns'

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

/** The project this proposal belongs to, once there is one. */
interface LinkedProject {
  id: string
  title: string
  teamType: TeamType
  scoringMode: ScoringMode
  members: Member[]
}

interface ProposalReview {
  id: string
  stage: string
  action: string
  reviewerId: string | null
  reviewerName: string
  comment: string | null
  createdAt: string
}

export function ProposalDetailView() {
  const { user, params, navigate } = useAppStore()
  const id = params.id
  const { data, loading, error, refetch } = useFetch<{ item: Proposal; project: LinkedProject | null; reviews: ProposalReview[] }>(id ? `/api/proposals/${id}` : null, [id])

  const [title, setTitle] = React.useState('')
  const [abstract, setAbstract] = React.useState('')
  const [comment, setComment] = React.useState('')
  const [team, setTeam] = React.useState<TeamDraft>({ teamType: null, scoringMode: null, members: [] })
  const [deadline, setDeadline] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [uploading, setUploading] = React.useState(false)
  const [acting, setActing] = React.useState<string | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const proposal = data?.item
  const project = data?.project ?? null
  const reviews = data?.reviews ?? []

  React.useEffect(() => {
    if (proposal) {
      setTitle(proposal.title)
      setAbstract(proposal.abstract)
      setTeam({
        teamType: null,
        scoringMode: null,
        members: [{ id: proposal.studentId, name: proposal.studentName, avatar: proposal.studentAvatar }],
      })
    }
  }, [proposal])

  if (!id) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <EmptyState title="No proposal selected" description="Go back to Proposals and pick one to view." icon={<FileText className="h-16 w-16" />} />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="h-8 w-2/3 animate-shimmer rounded" />
        <div className="h-40 animate-shimmer rounded" />
      </div>
    )
  }

  if (error || !proposal) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <Card className="border-destructive/30">
          <CardContent className="p-6 flex items-center gap-3 text-destructive">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <div>
              <div className="font-medium text-sm">Couldn&apos;t load this proposal</div>
              <div className="text-xs text-muted-foreground mt-0.5">It may have been deleted, or you don&apos;t have access.</div>
            </div>
            <Button size="sm" variant="outline" className="ml-auto" onClick={() => navigate('proposals')}>Back to Proposals</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isOwner = user?.id === proposal.studentId
  const isDraft = proposal.stage === 'DRAFT'
  const canEdit = isOwner && isDraft
  const isWaiting = proposal.stage === 'SUPERVISOR_REVIEW'
  const canDecide = user?.role === 'SUPERVISOR' && isWaiting && proposal.supervisorId === user.id

  async function saveDraft() {
    setSaving(true)
    try {
      const res = await fetch(`/api/proposals/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, abstract }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || 'Save failed')
      toast.success('Draft saved')
      refetch()
    } catch (err) {
      toast.error('Failed to save draft', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(false)
    }
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData })
      const uploadJson = await uploadRes.json()
      if (!uploadRes.ok) throw new Error(uploadJson?.error || 'Upload failed')
      const putRes = await fetch(`/api/proposals/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileUrl: uploadJson.file.url, fileName: uploadJson.file.originalName }),
      })
      if (!putRes.ok) throw new Error((await putRes.json().catch(() => ({})))?.error || 'Failed to attach file')
      toast.success('File attached')
      refetch()
    } catch (err) {
      toast.error('Upload failed', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function runAction(action: string) {
    const approving = action === 'SUPERVISOR_APPROVE'
    const teamChoice = teamPayload(team)
    if (approving) {
      const problem = teamSetupProblem(teamChoice as Partial<TeamSetup>) ?? (!project && !deadline ? 'Choose the project deadline' : null)
      if (problem) {
        toast.error(problem)
        return
      }
    }
    setActing(action)
    try {
      const res = await fetch(`/api/proposals/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          comment: comment.trim() || undefined,
          ...(approving && { team: teamChoice, deadline: project ? undefined : deadline }),
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Action failed')
      toast.success(PROPOSAL_ACTION_LABELS[action] || 'Updated')
      setComment('')
      refetch()
    } catch (err) {
      toast.error('Action failed', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setActing(null)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <Button variant="ghost" size="sm" onClick={() => navigate('proposals')} className="mb-4 -ml-2">
          <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back to Proposals
        </Button>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Badge className={PROPOSAL_STAGE_COLORS[proposal.stage] || 'bg-muted text-muted-foreground'}>{PROPOSAL_STAGE_LABELS[proposal.stage] || proposal.stage}</Badge>
          {isWaiting && <Badge variant="outline">{waitingLabel(proposal)}</Badge>}
        </div>
        <div className="flex items-center gap-3 mb-2">
          <Avatar className="h-9 w-9">
            <AvatarImage src={proposal.studentAvatar || undefined} />
            <AvatarFallback>{proposal.studentName[0]}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium text-sm">{proposal.studentName}</div>
            <div className="text-xs text-muted-foreground">Updated {formatDistanceToNow(new Date(proposal.updatedAt), { addSuffix: true })}</div>
          </div>
        </div>
      </motion.div>

      <Card className="mt-6">
        <CardHeader>
          {canEdit ? (
            <div className="space-y-1.5">
              <Label htmlFor="pd-title">Title</Label>
              <Input id="pd-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
          ) : (
            <CardTitle>{proposal.title}</CardTitle>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {canEdit ? (
            <div className="space-y-1.5">
              <Label htmlFor="pd-abstract">Abstract</Label>
              <Textarea id="pd-abstract" value={abstract} onChange={(e) => setAbstract(e.target.value)} rows={6} />
            </div>
          ) : (
            <CardDescription className="whitespace-pre-wrap leading-relaxed">{proposal.abstract}</CardDescription>
          )}

          {/* Attachment */}
          <div className="flex items-center gap-2 text-sm">
            {proposal.fileUrl ? (
              <a href={proposal.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-primary hover:underline">
                <Paperclip className="h-3.5 w-3.5" /> {proposal.fileName || 'Attached file'}
              </a>
            ) : (
              <span className="text-muted-foreground text-xs">No file attached</span>
            )}
          </div>

          {canEdit && (
            <div className="flex flex-wrap gap-2 pt-2">
              <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelected} />
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                {uploading ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Upload className="h-3.5 w-3.5 mr-1" />}
                {proposal.fileUrl ? 'Replace file' : 'Upload file'}
              </Button>
              <Button variant="outline" size="sm" onClick={saveDraft} disabled={saving}>
                {saving ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : null} Save draft
              </Button>
              <Button size="sm" onClick={() => runAction('SUBMIT')} disabled={acting !== null}>
                {acting === 'SUBMIT' ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Send className="h-3.5 w-3.5 mr-1" />}
                Submit for review
              </Button>
            </div>
          )}

          {isWaiting && !canDecide && (
            <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                Waiting for {proposal.supervisorName || 'a supervisor'} to decide.
              </p>
              {user?.role === 'ADMIN' && <ProposalReminderButton proposalId={proposal.id} />}
            </div>
          )}

          {proposal.stage === 'APPROVED' && project && (
            <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {project.teamType === 'TEAM' ? 'Team' : 'Solo'} project: {project.members.map((m) => m.name).join(', ')}
              </p>
              <Button size="sm" variant="outline" onClick={() => navigate('project-detail', { id: project.id })}>
                <FolderKanban className="h-3.5 w-3.5 mr-1" /> Open project
              </Button>
            </div>
          )}

          {canDecide && (
            <div className="pt-3 border-t space-y-3">
              <p className="text-sm text-muted-foreground">
                Your decision is final. The student is told right away. To approve, choose who works on the project. You can change the team and the scoring later.
              </p>
              <TeamSetupFields
                value={team}
                onChange={setTeam}
                owner={{ id: proposal.studentId, name: proposal.studentName, avatar: proposal.studentAvatar }}
              />
              {!project && (
                <div className="space-y-1.5">
                  <Label htmlFor="pd-deadline">Project deadline</Label>
                  <Input id="pd-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="sm:max-w-52" />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="pd-comment">Review comment (optional)</Label>
                <Textarea id="pd-comment" value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="Feedback for the student…" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  className="bg-success text-success-foreground hover:bg-success/90"
                  disabled={acting !== null}
                  onClick={() => runAction('SUPERVISOR_APPROVE')}
                >
                  {acting?.endsWith('APPROVE') ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5 mr-1" />}
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-destructive/30 text-destructive hover:bg-destructive/5"
                  disabled={acting !== null}
                  onClick={() => runAction('SUPERVISOR_REJECT')}
                >
                  {acting?.endsWith('REJECT') ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <XCircle className="h-3.5 w-3.5 mr-1" />}
                  Reject
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4" /> Review timeline</CardTitle>
          <CardDescription>Every stage transition, in order.</CardDescription>
        </CardHeader>
        <CardContent>
          {reviews.length === 0 ? (
            <p className="text-sm text-muted-foreground">No transitions yet — still a draft.</p>
          ) : (
            <ol className="space-y-4">
              {reviews.map((r) => (
                <li key={r.id} className="flex gap-3">
                  <div className="h-2 w-2 rounded-full bg-primary mt-1.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{PROPOSAL_ACTION_LABELS[r.action] || r.action}</div>
                    <div className="text-xs text-muted-foreground">
                      {r.reviewerName} · {format(new Date(r.createdAt), 'PPp')}
                    </div>
                    {r.comment && <p className="text-xs mt-1 text-muted-foreground italic">&quot;{r.comment}&quot;</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
