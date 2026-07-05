'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  ClipboardCheck, CheckCircle2, XCircle, Clock, FileText, AlertTriangle,
  ArrowRight,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ProgressRing, StatusPill, EmptyState } from '@/components/ui-shared'
import { useFetch } from '@/hooks/use-fetch'
import { formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'

interface Project {
  id: string; title: string; description: string; coverImage: string
  status: string; progress: number; deadline: string
  supervisorName: string; supervisorAvatar: string
  departmentId: string; teamMembers: string
}

// Mock pending items — in a real app these would come from a submissions API
const PENDING_ITEMS = [
  { id: 'sub-1', type: 'Weekly Report', projectId: 'p-0', studentName: 'Sophea Chhay', studentAvatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Sophea%20Chhay&radius=50', submittedAt: new Date(Date.now() - 2 * 3600000).toISOString(), title: 'Week 12 — Progress on Neural Compression', priority: 'NORMAL' },
  { id: 'sub-2', type: 'Project Proposal', projectId: 'p-1', studentName: 'Priya Sharma', studentAvatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Priya%20Sharma&radius=50', submittedAt: new Date(Date.now() - 5 * 3600000).toISOString(), title: 'Microgrid Controller — Final Proposal Draft', priority: 'IMPORTANT' },
  { id: 'sub-3', type: 'Defense Request', projectId: 'p-2', studentName: 'Diego Ramirez', studentAvatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Diego%20Ramirez&radius=50', submittedAt: new Date(Date.now() - 26 * 3600000).toISOString(), title: 'Request to schedule defense for Bimanual Surgical Robot', priority: 'URGENT' },
  { id: 'sub-4', type: 'Weekly Report', projectId: 'p-3', studentName: 'Mei Lin', studentAvatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Mei%20Lin&radius=50', submittedAt: new Date(Date.now() - 48 * 3600000).toISOString(), title: 'Week 12 — CRISPR Diagnostic progress', priority: 'NORMAL' },
]

export function ReviewQueueView() {
  const { user, navigate } = useAppStore()
  const { data } = useFetch<{ items: Project[] }>('/api/projects?limit=12')
  const projects = data?.items ?? []

  const approve = (item: typeof PENDING_ITEMS[0]) => {
    toast.success(`Approved: ${item.title}`, { description: `${item.studentName} has been notified.` })
  }
  const reject = (item: typeof PENDING_ITEMS[0]) => {
    toast.error(`Requested changes: ${item.title}`, { description: `${item.studentName} has been notified.` })
  }

  const stats = {
    pending: PENDING_ITEMS.length,
    urgent: PENDING_ITEMS.filter((i) => i.priority === 'URGENT').length,
    important: PENDING_ITEMS.filter((i) => i.priority === 'IMPORTANT').length,
    today: PENDING_ITEMS.filter((i) => Date.now() - new Date(i.submittedAt).getTime() < 86400000).length,
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <ClipboardCheck className="h-3.5 w-3.5 text-accent" />
          <span>Supervisor workspace</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Review Queue</h1>
        <p className="mt-2 text-muted-foreground max-w-2xl">
          Submissions from your students awaiting your review — weekly reports, project proposals, and defense requests. Approve or request changes with one click.
        </p>
      </motion.div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><div className="text-2xl font-bold">{stats.pending}</div><div className="text-xs text-muted-foreground">Pending review</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-2xl font-bold text-destructive">{stats.urgent}</div><div className="text-xs text-muted-foreground">Urgent</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-2xl font-bold text-warning">{stats.important}</div><div className="text-xs text-muted-foreground">Important</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-2xl font-bold text-info">{stats.today}</div><div className="text-xs text-muted-foreground">Submitted today</div></CardContent></Card>
      </div>

      {/* Pending items */}
      <div className="mt-8 space-y-3">
        {PENDING_ITEMS.length === 0 && (
          <EmptyState
            title="Queue is empty"
            description="No submissions awaiting your review. You're all caught up!"
            icon={<CheckCircle2 className="h-16 w-16" />}
          />
        )}

        {PENDING_ITEMS.map((item, i) => (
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
                    <AvatarImage src={item.studentAvatar} />
                    <AvatarFallback>{item.studentName[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-[10px]">{item.type}</Badge>
                      {item.priority === 'URGENT' && <Badge variant="destructive" className="text-[9px] h-4">Urgent</Badge>}
                      {item.priority === 'IMPORTANT' && <Badge className="bg-warning/15 text-warning text-[9px] h-4">Important</Badge>}
                    </div>
                    <div className="font-medium text-sm truncate">{item.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {item.studentName} · {formatDistanceToNow(new Date(item.submittedAt), { addSuffix: true })}
                    </div>
                  </div>
                </div>
                {/* Actions row — wraps below content on mobile */}
                <div className="flex gap-2 mt-3 sm:mt-0 sm:justify-end">
                  <Button size="sm" onClick={() => approve(item)} className="bg-success text-success-foreground hover:bg-success/90 flex-1 sm:flex-initial">
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> <span className="sm:hidden">Approve</span><span className="hidden sm:inline">Approve</span>
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => reject(item)} className="border-destructive/30 text-destructive hover:bg-destructive/5 flex-1 sm:flex-initial">
                    <XCircle className="h-3.5 w-3.5 mr-1" /> <span className="sm:hidden">Changes</span><span className="hidden sm:inline">Request changes</span>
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
              When you approve a weekly report, the student's progress is automatically updated. Use "Request changes" to send feedback.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
