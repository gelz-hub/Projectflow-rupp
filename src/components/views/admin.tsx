'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  ShieldCheck, Users, Building2, FileText, Activity, AlertTriangle,
  CheckCircle2, Database, Server, Settings, UserCog, Bell,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AnimatedCounter, SectionHeading } from '@/components/ui-shared'
import { useFetch } from '@/hooks/use-fetch'
import { format, formatDistanceToNow } from 'date-fns'

interface UserRow {
  id: string; name: string; email: string; avatar: string; role: string
  title: string | null; departmentId: string | null; createdAt: string
}
interface DeptRow {
  id: string; name: string; studentCount: number; projectCount: number; publicationCount: number
}

export function AdminView() {
  const { user, navigate } = useAppStore()
  const { data: usersData } = useFetch<{ items: UserRow[] }>('/api/users?role=STUDENT')
  const { data: facultyData } = useFetch<{ items: UserRow[] }>('/api/users?role=FACULTY')
  const { data: deptsData } = useFetch<{ items: DeptRow[] }>('/api/departments')
  const { data: notifData } = useFetch<{ unreadCount: number }>('/api/notifications?filter=UNREAD')

  const students = usersData?.items ?? []
  const faculty = facultyData?.items ?? []
  const depts = deptsData?.items ?? []
  const unread = notifData?.unreadCount ?? 0

  const stats = [
    { label: 'Total users', value: students.length + faculty.length + 3, icon: Users, color: 'text-info', bg: 'bg-info/10' },
    { label: 'Faculties', value: depts.length, icon: Building2, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Students', value: students.length, icon: Users, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Faculty', value: faculty.length, icon: UserCog, color: 'text-accent', bg: 'bg-accent/10' },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <ShieldCheck className="h-3.5 w-3.5 text-destructive" />
          <span>Admin panel</span><span>·</span><span>Restricted access</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Campus Administration</h1>
            <p className="mt-2 text-muted-foreground max-w-2xl">
              Manage users, faculties, content, and platform settings across all of RUPP.
            </p>
          </div>
          <Badge className="bg-destructive/15 text-destructive">
            <ShieldCheck className="h-3 w-3 mr-1" /> Administrator · {user?.name}
          </Badge>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card>
              <CardContent className="p-5 flex items-center gap-3">
                <div className={'h-11 w-11 rounded-xl grid place-items-center ' + s.bg}>
                  <s.icon className={'h-5 w-5 ' + s.color} />
                </div>
                <div>
                  <AnimatedCounter value={s.value} className="text-2xl font-bold" />
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="users" className="mt-8">
        <TabsList>
          <TabsTrigger value="users"><Users className="h-3.5 w-3.5 mr-1.5" /> Users</TabsTrigger>
          <TabsTrigger value="faculties"><Building2 className="h-3.5 w-3.5 mr-1.5" /> Faculties</TabsTrigger>
          <TabsTrigger value="content"><FileText className="h-3.5 w-3.5 mr-1.5" /> Content</TabsTrigger>
          <TabsTrigger value="system"><Server className="h-3.5 w-3.5 mr-1.5" /> System</TabsTrigger>
        </TabsList>

        {/* Users tab */}
        <TabsContent value="users" className="mt-6 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Registered users</span>
                <Button size="sm"><UserCog className="h-3.5 w-3.5 mr-1" /> Add user</Button>
              </CardTitle>
              <CardDescription>All students, faculty, and staff with platform access.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {/* The 3 demo accounts first */}
                {[
                  { id: 'demo-student', name: 'Sophea Chhay', email: 'student@rupp.edu.kh', role: 'STUDENT', title: 'Senior', departmentId: 'ite', avatar: user?.avatar, createdAt: new Date().toISOString() },
                  { id: 'demo-supervisor', name: 'Dr. Sarah Chen', email: 'supervisor@rupp.edu.kh', role: 'SUPERVISOR', title: 'Associate Professor', departmentId: 'ite', avatar: user?.avatar, createdAt: new Date().toISOString() },
                  { id: 'demo-admin', name: 'RUPP Administrator', email: 'admin@rupp.edu.kh', role: 'ADMIN', title: 'System Administrator', departmentId: 'ite', avatar: user?.avatar, createdAt: new Date().toISOString() },
                ].map((u) => (
                  <UserRow key={u.id} user={u} onProfile={() => navigate('student-profile', { id: u.id })} />
                ))}
                {faculty.slice(0, 8).map((u) => (
                  <UserRow key={u.id} user={u} onProfile={() => navigate('student-profile', { id: u.id })} />
                ))}
                {students.slice(0, 8).map((u) => (
                  <UserRow key={u.id} user={u} onProfile={() => navigate('student-profile', { id: u.id })} />
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Faculties tab */}
        <TabsContent value="faculties" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Faculties & Institutes</span>
                <Button size="sm"><Building2 className="h-3.5 w-3.5 mr-1" /> Add faculty</Button>
              </CardTitle>
              <CardDescription>All RUPP faculties and institutes on the platform.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-3">
                {depts.map((d) => (
                  <motion.button
                    key={d.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => navigate('department-detail', { id: d.id })}
                    className="text-left p-4 rounded-lg border border-border/60 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-semibold text-sm">{d.name}</div>
                      <Badge variant="outline" className="text-[10px]">{d.id}</Badge>
                    </div>
                    <div className="flex gap-4 text-xs text-muted-foreground">
                      <span>{d.studentCount.toLocaleString()} students</span>
                      <span>{d.projectCount} projects</span>
                      <span>{d.publicationCount} papers</span>
                    </div>
                  </motion.button>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Content tab */}
        <TabsContent value="content" className="mt-6 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Content moderation</CardTitle>
              <CardDescription>Review and moderate news, announcements, and comments.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-lg border border-border/60">
                  <div className="text-2xl font-bold text-success flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" /> 15
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Published articles</div>
                </div>
                <div className="p-4 rounded-lg border border-border/60">
                  <div className="text-2xl font-bold text-warning flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5" /> 2
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Pending review</div>
                </div>
                <div className="p-4 rounded-lg border border-border/60">
                  <div className="text-2xl font-bold text-destructive flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5" /> 0
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Flagged content</div>
                </div>
              </div>
              <Button className="w-full mt-4" variant="outline" onClick={() => navigate('news')}>
                Open content hub <FileText className="h-4 w-4 ml-1" />
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* System tab */}
        <TabsContent value="system" className="mt-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Server className="h-4 w-4" /> System health</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { label: 'API response time', value: 42, max: 100, unit: 'ms', good: true },
                  { label: 'Database load', value: 28, max: 100, unit: '%', good: true },
                  { label: 'Storage used', value: 64, max: 100, unit: '%', good: true },
                  { label: 'Active sessions', value: 248, max: 500, unit: '', good: true },
                ].map((m) => (
                  <div key={m.label}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span>{m.label}</span>
                      <span className="text-muted-foreground">{m.value}{m.unit}</span>
                    </div>
                    <Progress value={(m.value / m.max) * 100} className="h-1.5" />
                  </div>
                ))}
                <div className="flex items-center gap-2 pt-2 text-sm text-success">
                  <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
                  All systems operational
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Bell className="h-4 w-4" /> Notifications</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 rounded-lg bg-muted/40">
                    <span className="text-sm">Unread system notifications</span>
                    <Badge variant="destructive">{unread}</Badge>
                  </div>
                  <Button variant="outline" className="w-full" onClick={() => navigate('notifications')}>
                    View notification center
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Settings className="h-4 w-4" /> Platform settings</CardTitle>
              <CardDescription>Manage global RUPP ProjectFlow configuration.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                {[
                  { label: 'Default language', value: 'English + Khmer' },
                  { label: 'SSO provider', value: 'RUPP Active Directory' },
                  { label: 'Academic year', value: '2025–2026' },
                  { label: 'Current semester', value: 'Semester 2' },
                  { label: 'Maintenance window', value: 'Sun 02:00–04:00' },
                  { label: 'Backup schedule', value: 'Daily 23:00 ICT' },
                ].map((s) => (
                  <div key={s.label} className="flex justify-between p-3 rounded-lg border border-border/60">
                    <span className="text-muted-foreground">{s.label}</span>
                    <span className="font-medium">{s.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function UserRow({ user, onProfile }: { user: UserRow; onProfile: () => void }) {
  const roleColors: Record<string, string> = {
    STUDENT: 'bg-info/15 text-info',
    FACULTY: 'bg-muted text-muted-foreground',
    SUPERVISOR: 'bg-accent/15 text-accent-foreground',
    ADMIN: 'bg-destructive/15 text-destructive',
  }
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-border/60 hover:bg-muted/40 transition-colors">
      <Avatar className="h-9 w-9">
        <AvatarImage src={user.avatar} />
        <AvatarFallback>{user.name[0]}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm truncate">{user.name}</div>
        <div className="text-xs text-muted-foreground truncate">{user.email}</div>
      </div>
      <Badge className={roleColors[user.role] || 'bg-muted text-muted-foreground'}>
        {user.role.toLowerCase()}
      </Badge>
      <div className="text-xs text-muted-foreground hidden sm:block w-24 text-right">
        {user.departmentId || '—'}
      </div>
      <Button size="sm" variant="ghost" onClick={onProfile}>View</Button>
    </div>
  )
}
