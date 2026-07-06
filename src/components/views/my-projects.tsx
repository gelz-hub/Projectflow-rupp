'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  FolderKanban, Clock, CheckCircle2, AlertCircle, Upload, FileText,
  TrendingUp, Calendar,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import { ProgressRing, StatusPill, SmartImage, EmptyState, SectionHeading } from '@/components/ui-shared'
import { useFetch } from '@/hooks/use-fetch'
import { format, formatDistanceToNow } from 'date-fns'
import { toast } from 'sonner'

interface Project {
  id: string; title: string; description: string; coverImage: string
  status: string; progress: number; deadline: string
  supervisorName: string; supervisorAvatar: string
  departmentId: string; teamMembers: string; tags: string
}

export function MyProjectsView() {
  const { user, navigate } = useAppStore()
  const { data, loading } = useFetch<{ items: Project[] }>('/api/projects?limit=50')
  // Filter projects where the current user is a team member (matched by name)
  const myProjects = (data?.items ?? []).filter((p) => {
    if (!user) return false
    try {
      const members = JSON.parse(p.teamMembers || '[]') as Array<{ name?: string }>
      return members.some((m) => m.name === user.name)
    } catch {
      return false
    }
  })

  const stats = {
    total: myProjects.length,
    inProgress: myProjects.filter((p) => p.status === 'IN_PROGRESS').length,
    completed: myProjects.filter((p) => p.status === 'COMPLETED').length,
    overdue: myProjects.filter((p) => p.status === 'OVERDUE').length,
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <FolderKanban className="h-3.5 w-3.5 text-info" />
          <span>Student workspace</span>
        </div>
        <h1 className="saas-page-title">My Projects</h1>
        <p className="mt-2 text-muted-foreground max-w-2xl">
          Projects you are currently working on as a team member. Submit weekly reports, track deadlines, and collaborate with your supervisor.
        </p>
      </motion.div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><div className="text-2xl font-bold">{stats.total}</div><div className="text-xs text-muted-foreground">Total projects</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-2xl font-bold text-info">{stats.inProgress}</div><div className="text-xs text-muted-foreground">In progress</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-2xl font-bold text-success">{stats.completed}</div><div className="text-xs text-muted-foreground">Completed</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-2xl font-bold text-destructive">{stats.overdue}</div><div className="text-xs text-muted-foreground">Overdue</div></CardContent></Card>
      </div>

      {/* Project list */}
      <div className="mt-8 space-y-4">
        {loading && Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="overflow-hidden">
            <div className="h-32 animate-shimmer" />
          </Card>
        ))}

        {!loading && myProjects.length === 0 && (
          <EmptyState
            title="No projects yet"
            description="You haven't been added to any projects. Contact your supervisor to get assigned to a research project."
            action={<Button onClick={() => navigate('projects')}>Browse all projects</Button>}
          />
        )}

        {myProjects.map((p, i) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="overflow-hidden hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row">
                <SmartImage src={p.coverImage} alt={p.title} className="w-full sm:w-48 h-32 sm:h-auto shrink-0" />
                <CardContent className="p-5 flex-1">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <h3 className="font-semibold text-lg leading-snug">{p.title}</h3>
                      <p className="text-sm text-muted-foreground mt-0.5">{p.description}</p>
                    </div>
                    <StatusPill status={p.status} />
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <Avatar className="h-6 w-6"><AvatarImage src={p.supervisorAvatar} /><AvatarFallback>{p.supervisorName[0]}</AvatarFallback></Avatar>
                    <span className="text-xs text-muted-foreground">Supervised by <span className="font-medium text-foreground">{p.supervisorName}</span></span>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <div className="text-muted-foreground mb-1">Progress</div>
                      <div className="flex items-center gap-2">
                        <Progress value={p.progress} className="h-1.5 flex-1" />
                        <span className="font-medium">{p.progress}%</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Deadline</div>
                      <div className="flex items-center gap-1 font-medium">
                        <Calendar className="h-3 w-3" /> {format(new Date(p.deadline), 'MMM d, yyyy')}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground mb-1">Days left</div>
                      <div className="font-medium">{Math.max(0, Math.ceil((new Date(p.deadline).getTime() - Date.now()) / 86400000))} days</div>
                    </div>
                  </div>

                  {/* Student-only actions */}
                  <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-border/40">
                    <Button
                      size="sm"
                      onClick={async () => {
                        try {
                          const res = await fetch('/api/submissions', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              type: 'WEEKLY_REPORT',
                              title: `Weekly report — ${p.title}`,
                              studentId: user?.id,
                              studentName: user?.name,
                              studentAvatar: user?.avatar,
                              supervisorId: null,
                              projectId: p.id,
                              projectName: p.title,
                              priority: 'NORMAL',
                            }),
                          })
                          if (!res.ok) throw new Error('Failed to submit')
                          toast.success('Weekly report submitted!', { description: 'Your supervisor has been notified and will review it shortly.' })
                        } catch {
                          toast.error('Failed to submit weekly report')
                        }
                      }}
                    >
                      <Upload className="h-3.5 w-3.5 mr-1" /> Submit weekly report
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => navigate('project-detail', { id: p.id })}>
                      <FileText className="h-3.5 w-3.5 mr-1" /> View details
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => navigate('meetings')}>
                      <Calendar className="h-3.5 w-3.5 mr-1" /> Request meeting
                    </Button>
                  </div>
                </CardContent>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
