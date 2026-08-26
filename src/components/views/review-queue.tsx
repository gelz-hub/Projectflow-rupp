'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  ClipboardCheck, CheckCircle2, XCircle, AlertTriangle,
  Loader2,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { EmptyState } from '@/components/ui-shared'
import { useFetch } from '@/hooks/use-fetch'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'

interface Submission {
  id: string
  type: string
  title: string
  studentId: string
  studentName: string
  studentAvatar: string | null
  supervisorId: string | null
  projectId: string | null
  projectName: string | null
  priority: string
  status: string
  feedback: string | null
  submittedAt: string
  reviewedAt: string | null
}

const TYPE_LABELS: Record<string, string> = {
  WEEKLY_REPORT: 'Weekly Report',
  PROJECT_PROPOSAL: 'Project Proposal',
  DEFENSE_REQUEST: 'Defense Request',
  FINAL_REPORT: 'Final Report',
}

export function ReviewQueueView() {
  const { user } = useAppStore()
  const { data, loading, refetch } = useFetch<{ items: Submission[] }>(
    user ? `/api/submissions?supervisorId=${user.id}&status=PENDING` : null
  )
  const items = data?.items ?? []
  const [actioning, setActioning] = React.useState<string | null>(null)

  const handleApprove = async (item: Submission) => {
    setActioning(item.id)
    try {
      const res = await fetch('/api/submissions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, action: 'APPROVE' }),
      })
      if (!res.ok) throw new Error('Failed to approve')
      toast.success(`Approved: ${item.title}`, { description: `${item.studentName} has been notified.` })
      refetch()
    } catch {
      toast.error('Failed to approve submission')
    } finally {
      setActioning(null)
    }
  }

  const handleReject = async (item: Submission) => {
    setActioning(item.id)
    try {
      const res = await fetch('/api/submissions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, action: 'REJECT' }),
      })
      if (!res.ok) throw new Error('Failed to request changes')
      toast.error(`Changes requested: ${item.title}`, { description: `${item.studentName} has been notified.` })
      refetch()
    } catch {
      toast.error('Failed to request changes')
    } finally {
      setActioning(null)
    }
  }

  const stats = {
    pending: items.length,
    urgent: items.filter((i) => i.priority === 'URGENT').length,
    important: items.filter((i) => i.priority === 'IMPORTANT').length,
    today: items.filter((i) => Date.now() - new Date(i.submittedAt).getTime() < 86400000).length,
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <ClipboardCheck className="h-3.5 w-3.5 text-accent" />
          <span>Supervisor workspace</span>
        </div>
        <h1 className="saas-page-title">Review Queue</h1>
        <p className="mt-2 text-muted-foreground max-w-2xl">
          Submissions from your students awaiting your review — weekly reports, project proposals, and defense requests. Approve or request changes with one click.
        </p>
      </motion.div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <Card><CardContent className="p-3.5 sm:p-4"><div className="text-xl sm:text-2xl font-bold">{stats.pending}</div><div className="text-xs text-muted-foreground">Pending review</div></CardContent></Card>
        <Card><CardContent className="p-3.5 sm:p-4"><div className="text-xl sm:text-2xl font-bold text-destructive">{stats.urgent}</div><div className="text-xs text-muted-foreground">Urgent</div></CardContent></Card>
        <Card><CardContent className="p-3.5 sm:p-4"><div className="text-xl sm:text-2xl font-bold text-warning">{stats.important}</div><div className="text-xs text-muted-foreground">Important</div></CardContent></Card>
        <Card><CardContent className="p-3.5 sm:p-4"><div className="text-xl sm:text-2xl font-bold text-info">{stats.today}</div><div className="text-xs text-muted-foreground">Submitted today</div></CardContent></Card>
      </div>

      {/* Pending items */}
      <div className="mt-8 space-y-3">
        {loading && Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}><CardContent className="p-4"><div className="h-16 animate-shimmer rounded" /></CardContent></Card>
        ))}

        {!loading && items.length === 0 && (
          <EmptyState
            title="Queue is empty"
            description="No submissions awaiting your review. You're all caught up!"
            icon={<CheckCircle2 className="h-16 w-16" />}
          />
        )}

        {items.map((item, i) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.25, ease: [0, 0, 0.2, 1] }}
          >
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                {/* Top row: avatar + info (stacks vertically on mobile) */}
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarImage src={item.studentAvatar || undefined} />
                    <AvatarFallback>{item.studentName[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
                      <Badge variant="outline" className="text-[10px]">{TYPE_LABELS[item.type] || item.type}</Badge>
                      {item.priority === 'URGENT' && <Badge variant="destructive" className="text-[9px] h-4">Urgent</Badge>}
                      {item.priority === 'IMPORTANT' && <Badge className="bg-warning/15 text-warning text-[9px] h-4">Important</Badge>}
                    </div>
                    <div className="font-medium text-sm truncate">{item.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5 truncate">
                      {item.studentName} · {formatDistanceToNow(new Date(item.submittedAt), { addSuffix: true })}
                      {item.projectName && <span className="hidden sm:inline"> · {item.projectName}</span>}
                    </div>
                  </div>
                </div>
                {/* Actions row — stacked full-width, touch-friendly on mobile; compact + right-aligned from sm: up */}
                <div className="flex flex-col sm:flex-row gap-2 mt-4 sm:mt-0 sm:justify-end">
                  <Button
                    size="sm"
                    onClick={() => handleApprove(item)}
                    disabled={actioning === item.id}
                    className="bg-success text-success-foreground hover:bg-success/90 h-11 sm:h-8 w-full sm:w-auto"
                  >
                    {actioning === item.id ? <Loader2 className="h-4 w-4 sm:h-3.5 sm:w-3.5 mr-1 animate-spin" /> : <CheckCircle2 className="h-4 w-4 sm:h-3.5 sm:w-3.5 mr-1" />}
                    <span>Approve</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleReject(item)}
                    disabled={actioning === item.id}
                    className="border-destructive/30 text-destructive hover:bg-destructive/5 h-11 sm:h-8 w-full sm:w-auto"
                  >
                    <XCircle className="h-4 w-4 sm:h-3.5 sm:w-3.5 mr-1" /> <span>Request changes</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Supervisor tip */}
      <Card className="mt-8 liquid-glass">
        <CardContent className="p-5 flex items-start gap-3">
          <div className="h-10 w-10 rounded-lg bg-accent/10 text-accent grid place-items-center shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-semibold text-sm">Supervisor responsibilities</h4>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              Review submissions within 48 hours. Urgent items (defense requests) should be reviewed within 24 hours.
              When you approve a weekly report, the student&apos;s progress is automatically updated. Use &quot;Request changes&quot; to send feedback.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
