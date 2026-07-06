'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Users, FolderKanban, Clock, Mail, ArrowRight, TrendingUp,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import { ProgressRing, EmptyState } from '@/components/ui-shared'
import { useFetch } from '@/hooks/use-fetch'
import { formatDistanceToNow } from 'date-fns'

interface Student {
  id: string
  name: string
  avatar: string | null
  title: string | null
  departmentId: string | null
  supervisorId: string | null
  createdAt: string
}

interface Project {
  id: string
  title: string
  status: string
  progress: number
  supervisorId: string | null
  teamMembers: string
}

export function MyStudentsView() {
  const { user, navigate } = useAppStore()

  // Fetch students where supervisorId === current user
  const { data: stuData, loading } = useFetch<{ items: Student[] }>(
    user ? `/api/users?supervisorId=${user.id}` : null
  )
  const students = stuData?.items ?? []

  // Fetch all projects to match against students
  const { data: projData } = useFetch<{ items: Project[] }>('/api/projects?limit=50')
  const allProjects = projData?.items ?? []

  // For each student, find their project (by team member name match)
  const studentsWithProjects = students.map((s) => {
    const project = allProjects.find((p) => {
      try {
        const members = JSON.parse(p.teamMembers || '[]') as Array<{ name?: string }>
        return members.some((m) => m.name === s.name)
      } catch {
        return false
      }
    })
    return {
      ...s,
      project: project?.title || 'No active project',
      projectId: project?.id,
      progress: project?.progress || 0,
      status: project?.status || 'IN_PROGRESS',
      lastActive: s.createdAt,
      reportsDue: 0, // Could query submissions for this
    }
  })

  const totalStudents = studentsWithProjects.length
  const activeProjects = studentsWithProjects.filter((s) => s.status === 'IN_PROGRESS').length
  const reportsDue = studentsWithProjects.reduce((sum, s) => sum + s.reportsDue, 0)
  const completed = studentsWithProjects.filter((s) => s.status === 'COMPLETED').length

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <Users className="h-3.5 w-3.5 text-accent" />
          <span>Supervisor workspace</span>
        </div>
        <h1 className="saas-page-title">My Students</h1>
        <p className="mt-2 text-muted-foreground max-w-2xl">
          Students you are currently supervising. Track their project progress, review reports, and schedule meetings.
        </p>
      </motion.div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card><CardContent className="p-4"><div className="text-2xl font-bold">{totalStudents}</div><div className="text-xs text-muted-foreground">Students</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-2xl font-bold text-info">{activeProjects}</div><div className="text-xs text-muted-foreground">Active projects</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-2xl font-bold text-warning">{reportsDue}</div><div className="text-xs text-muted-foreground">Reports due</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-2xl font-bold text-success">{completed}</div><div className="text-xs text-muted-foreground">Completed</div></CardContent></Card>
      </div>

      {/* Student list */}
      <div className="mt-8 grid sm:grid-cols-2 gap-4">
        {loading && Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}><CardContent className="p-5"><div className="h-32 animate-shimmer rounded" /></CardContent></Card>
        ))}

        {!loading && studentsWithProjects.length === 0 && (
          <div className="sm:col-span-2">
            <EmptyState
              title="No supervised students yet"
              description="You don't have any students assigned to you yet. Students will appear here once they are assigned to your supervision."
              icon={<Users className="h-16 w-16" />}
            />
          </div>
        )}

        {studentsWithProjects.map((s, i) => (
          <motion.div
            key={s.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
          >
            <Card className="hover:shadow-md transition-shadow h-full">
              <CardContent className="p-5">
                <div className="flex items-start gap-3 mb-3">
                  <Avatar className="h-12 w-12 shrink-0">
                    <AvatarImage src={s.avatar || undefined} />
                    <AvatarFallback>{s.name[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold truncate">{s.name}</h3>
                      {s.reportsDue > 0 && (
                        <Badge className="bg-warning/15 text-warning text-[9px] h-4">{s.reportsDue} report{s.reportsDue > 1 ? 's' : ''} due</Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">{s.title || 'Student'}{s.departmentId ? `, ${s.departmentId.toUpperCase()}` : ''}</div>
                  </div>
                  <ProgressRing value={s.progress} size={40} stroke={3} />
                </div>

                <div className="text-sm font-medium mb-1">{s.project}</div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Joined {formatDistanceToNow(new Date(s.lastActive), { addSuffix: true })}
                  </span>
                </div>

                {/* Supervisor-only actions */}
                <div className="flex flex-wrap gap-2 pt-3 border-t border-border/40">
                  <Button size="sm" variant="outline" onClick={() => navigate('student-profile', { id: s.id })}>
                    View profile
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => navigate('review-queue')}>
                    <FolderKanban className="h-3.5 w-3.5 mr-1" /> Review
                  </Button>
                  {s.projectId && (
                    <Button size="sm" variant="ghost" onClick={() => navigate('project-detail', { id: s.projectId })}>
                      <FolderKanban className="h-3.5 w-3.5 mr-1" /> Project
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
