'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  ShieldCheck, Users, Building2, FileText,
  Server, Settings, UserCog, Bell, Loader2, Plus, ClipboardList,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { CONTENT_TYPES, FACULTY_ROLE_LABEL } from '@/lib/constants'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { AnimatedCounter, EmptyState } from '@/components/ui-shared'
import { useFetch } from '@/hooks/use-fetch'

interface UserRow {
  id: string; name: string; email: string; avatar: string; role: string
  title: string | null; departmentId: string | null; createdAt: string
  supervisorId?: string | null
}
interface DeptRow {
  id: string; name: string; studentCount: number; projectCount: number; publicationCount: number
}
interface ProposalRow {
  id: string; title: string; studentName: string; stage: string
}

const ROLE_OPTIONS = ['STUDENT', 'FACULTY', 'SUPERVISOR', 'ADMIN']

/**
 * Display label per role, shared by the "Add user" role select and the
 * registered-users list badge below — a single source of truth so `FACULTY`
 * reads as "Lecturer" everywhere in this file rather than the raw role name.
 */
const ROLE_DISPLAY_LABELS: Record<string, string> = {
  STUDENT: 'Student',
  FACULTY: FACULTY_ROLE_LABEL,
  SUPERVISOR: 'Supervisor',
  ADMIN: 'Admin',
}

/* ---------- Add User dialog ---------- */
function AddUserDialog({
  open,
  onOpenChange,
  departments,
  onCreated,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  departments: DeptRow[]
  onCreated: () => void
}) {
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [role, setRole] = React.useState('STUDENT')
  const [departmentId, setDepartmentId] = React.useState('')
  const [title, setTitle] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  React.useEffect(() => {
    if (!open) return
    setName(''); setEmail(''); setRole('STUDENT'); setDepartmentId(''); setTitle(''); setPassword(''); setErrors({})
  }, [open])

  function validate() {
    const e: Record<string, string> = {}
    if (!name.trim() || name.trim().length < 2) e.name = 'Name must be at least 2 characters'
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = 'A valid email is required'
    if (password && password.length < 6) e.password = 'Password must be at least 6 characters if set'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSave() {
    if (!validate()) {
      toast.error('Please fix the highlighted fields')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          role,
          departmentId: departmentId || undefined,
          title: title.trim() || undefined,
          password: password.trim() || undefined,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Request failed')
      toast.success('User created', { description: name.trim() })
      onOpenChange(false)
      onCreated()
    } catch (err) {
      toast.error('Failed to create user', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a new user</DialogTitle>
          <DialogDescription>Create a platform account for a student, faculty member, supervisor, or administrator.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="au-name">Full name</Label>
            <Input id="au-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" aria-invalid={!!errors.name} />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="au-email">Email</Label>
            <Input id="au-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jane.doe@rupp.edu.kh" aria-invalid={!!errors.email} />
            {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="au-role">Role</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger id="au-role" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map((r) => <SelectItem key={r} value={r}>{ROLE_DISPLAY_LABELS[r]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="au-dept">Department</Label>
              <Select value={departmentId || '__none'} onValueChange={(v) => setDepartmentId(v === '__none' ? '' : v)}>
                <SelectTrigger id="au-dept" className="w-full"><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">None</SelectItem>
                  {departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="au-title">Title (optional)</Label>
            <Input id="au-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Senior, Associate Professor" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="au-password">Password (optional)</Label>
            <Input id="au-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Leave blank for no login access" aria-invalid={!!errors.password} />
            {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
            <p className="text-xs text-muted-foreground">Only Student, Supervisor, and Admin roles can log in even if a password is set.</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <><Loader2 className="size-4 animate-spin" /> Creating…</> : <><Plus className="size-4" /> Create user</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Add Content dialog ---------- */
function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

function AddContentDialog({
  open,
  onOpenChange,
  authorName,
  onCreated,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  authorName: string
  onCreated: () => void
}) {
  const [type, setType] = React.useState('NEWS')
  const [title, setTitle] = React.useState('')
  const [slugTouched, setSlugTouched] = React.useState(false)
  const [slug, setSlug] = React.useState('')
  const [excerpt, setExcerpt] = React.useState('')
  const [body, setBody] = React.useState('')
  const [coverImage, setCoverImage] = React.useState('')
  const [category, setCategory] = React.useState('')
  const [featured, setFeatured] = React.useState(false)
  const [saving, setSaving] = React.useState(false)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  React.useEffect(() => {
    if (!open) return
    setType('NEWS'); setTitle(''); setSlug(''); setSlugTouched(false); setExcerpt('')
    setBody(''); setCoverImage(''); setCategory(''); setFeatured(false); setErrors({})
  }, [open])

  React.useEffect(() => {
    if (!slugTouched) setSlug(slugify(title))
  }, [title, slugTouched])

  function validate() {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Title is required'
    if (!slug.trim()) e.slug = 'Slug is required'
    if (!excerpt.trim() || excerpt.trim().length < 10) e.excerpt = 'Excerpt must be at least 10 characters'
    if (!body.trim() || body.trim().length < 20) e.body = 'Body must be at least 20 characters'
    if (!coverImage.trim() || !/^https?:\/\//i.test(coverImage.trim())) e.coverImage = 'A valid cover image URL is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSave() {
    if (!validate()) {
      toast.error('Please fix the highlighted fields')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/contents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          title: title.trim(),
          slug: slug.trim(),
          excerpt: excerpt.trim(),
          body: body.trim(),
          coverImage: coverImage.trim(),
          authorName,
          category: category.trim() || undefined,
          featured,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Request failed')
      toast.success('Content published', { description: title.trim() })
      onOpenChange(false)
      onCreated()
    } catch (err) {
      toast.error('Failed to publish content', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle>Create content</DialogTitle>
          <DialogDescription>Publish a news article, announcement, or other content item to the hub.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ac-type">Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger id="ac-type" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CONTENT_TYPES.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ac-category">Category (optional)</Label>
              <Input id="ac-category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Campus Life" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ac-title">Title</Label>
            <Input id="ac-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New Cybersecurity Center Partners with Ministry" aria-invalid={!!errors.title} />
            {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ac-slug">Slug</Label>
            <Input id="ac-slug" value={slug} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true) }} placeholder="auto-generated-from-title" aria-invalid={!!errors.slug} />
            {errors.slug && <p className="text-xs text-destructive">{errors.slug}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ac-excerpt">Excerpt</Label>
            <Textarea id="ac-excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} placeholder="A short one- or two-sentence summary…" aria-invalid={!!errors.excerpt} />
            {errors.excerpt && <p className="text-xs text-destructive">{errors.excerpt}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ac-body">Body</Label>
            <Textarea id="ac-body" value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder="Full article content…" aria-invalid={!!errors.body} />
            {errors.body && <p className="text-xs text-destructive">{errors.body}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ac-cover">Cover image URL</Label>
            <Input id="ac-cover" value={coverImage} onChange={(e) => setCoverImage(e.target.value)} placeholder="https://images.unsplash.com/photo-…" aria-invalid={!!errors.coverImage} />
            {errors.coverImage && <p className="text-xs text-destructive">{errors.coverImage}</p>}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="size-4" />
            Feature this on the homepage
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? <><Loader2 className="size-4 animate-spin" /> Publishing…</> : <><Plus className="size-4" /> Publish</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Assign supervisor row (moved here from the removed Coordinator role) ---------- */
function AssignSupervisorRow({
  student,
  supervisors,
  onAssigned,
}: {
  student: UserRow
  supervisors: UserRow[]
  onAssigned: () => void
}) {
  const [saving, setSaving] = React.useState(false)
  const [value, setValue] = React.useState(student.supervisorId || '__none')

  async function assign(supervisorId: string) {
    setSaving(true)
    try {
      const res = await fetch(`/api/users/${student.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supervisorId: supervisorId === '__none' ? null : supervisorId }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Request failed')
      setValue(supervisorId)
      toast.success(`Supervisor updated for ${student.name}`)
      onAssigned()
    } catch (err) {
      toast.error('Failed to assign supervisor', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-border/60">
      <Avatar className="h-9 w-9">
        <AvatarImage src={student.avatar} />
        <AvatarFallback>{student.name[0]}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm truncate">{student.name}</div>
        <div className="text-xs text-muted-foreground truncate">{student.email}</div>
      </div>
      <Select value={value} onValueChange={assign} disabled={saving}>
        <SelectTrigger className="w-48">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <SelectValue placeholder="Unassigned" />}
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__none">Unassigned</SelectItem>
          {supervisors.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

export function AdminView() {
  const { user, navigate, params } = useAppStore()
  // Controlled (not Tabs' `defaultValue`) so the Admin Portal sidebar's per-tab
  // nav items (Users/Departments) actually switch tabs on every click — this
  // view doesn't remount between clicks since `view` stays 'admin' throughout.
  const [activeTab, setActiveTab] = React.useState(typeof params.tab === 'string' ? params.tab : 'users')
  React.useEffect(() => {
    if (typeof params.tab === 'string') setActiveTab(params.tab)
  }, [params.tab])
  const { data: usersData, refetch: refetchStudents } = useFetch<{ items: UserRow[] }>('/api/users?role=STUDENT')
  const { data: facultyData, refetch: refetchFaculty } = useFetch<{ items: UserRow[] }>('/api/users?role=FACULTY')
  const { data: supData } = useFetch<{ items: UserRow[] }>('/api/users?role=SUPERVISOR')
  const { data: deptsData } = useFetch<{ items: DeptRow[] }>('/api/departments')
  const { data: notifData } = useFetch<{ unreadCount: number }>(`/api/notifications?filter=UNREAD&userId=${user?.id ?? ''}`)
  const { data: proposalsData } = useFetch<{ items: ProposalRow[] }>('/api/proposals?stage=ADMIN_REVIEW')
  const [addUserOpen, setAddUserOpen] = React.useState(false)
  const [addContentOpen, setAddContentOpen] = React.useState(false)

  const students = usersData?.items ?? []
  const faculty = facultyData?.items ?? []
  const supervisors = supData?.items ?? []
  const depts = deptsData?.items ?? []
  const unread = notifData?.unreadCount ?? 0
  const pendingProposals = proposalsData?.items ?? []

  const stats = [
    { label: 'Total users', value: students.length + faculty.length + supervisors.length + 1, icon: Users, color: 'text-info', bg: 'bg-info/10' },
    { label: 'Faculties', value: depts.length, icon: Building2, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Students', value: students.length, icon: Users, color: 'text-success', bg: 'bg-success/10' },
    { label: 'Proposals awaiting review', value: pendingProposals.length, icon: ClipboardList, color: 'text-warning', bg: 'bg-warning/10' },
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
            <h1 className="saas-page-title">Campus Administration</h1>
            <p className="mt-2 text-muted-foreground max-w-2xl">
              Manage users, faculties, content, supervisor assignments, proposal reviews, and platform settings across all of RUPP.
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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-8">
        <TabsList>
          <TabsTrigger value="users"><Users className="h-3.5 w-3.5 mr-1.5" /> Users</TabsTrigger>
          <TabsTrigger value="supervisors"><UserCog className="h-3.5 w-3.5 mr-1.5" /> Supervisors</TabsTrigger>
          <TabsTrigger value="proposals"><ClipboardList className="h-3.5 w-3.5 mr-1.5" /> Proposals</TabsTrigger>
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
                <Button size="sm" onClick={() => setAddUserOpen(true)}><UserCog className="h-3.5 w-3.5 mr-1" /> Add user</Button>
              </CardTitle>
              <CardDescription>All students, faculty, and staff with platform access.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {/* The 3 flagship demo accounts first */}
                {[
                  { id: 'STU001', name: 'Kim Boreaksatya', email: 'ite24001@rupp.edu.kh', role: 'STUDENT', title: 'Year 4', departmentId: 'ite-fyp', avatar: user?.avatar ?? '', createdAt: new Date().toISOString() },
                  { id: 'SUP001', name: 'Dr. Sok Dara', email: 'sok.dara@rupp.edu.kh', role: 'SUPERVISOR', title: 'Associate Professor', departmentId: 'ite-fyp', avatar: user?.avatar ?? '', createdAt: new Date().toISOString() },
                  { id: 'ADM001', name: 'System Administrator', email: 'admin@projectflow.edu', role: 'ADMIN', title: 'Super Admin', departmentId: 'ite-fyp', avatar: user?.avatar ?? '', createdAt: new Date().toISOString() },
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

        {/* Supervisors tab (formerly the Coordinator role's "Assign Supervisors") */}
        <TabsContent value="supervisors" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Assign supervisors</CardTitle>
              <CardDescription>Set or change each student&apos;s assigned supervisor.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {students.length === 0 && (
                <EmptyState title="No students yet" description="Students will appear here once registered." icon={<Users className="h-16 w-16" />} />
              )}
              {students.map((s) => (
                <AssignSupervisorRow key={s.id} student={s} supervisors={supervisors} onAssigned={refetchStudents} />
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Proposals tab (formerly the Coordinator role's final-stage review) */}
        <TabsContent value="proposals" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Proposals awaiting admin review</CardTitle>
              <CardDescription>Proposals already approved by a supervisor, pending your decision.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {pendingProposals.length === 0 ? (
                <EmptyState title="Nothing to review" description="No proposals are currently awaiting admin review." icon={<ClipboardList className="h-16 w-16" />} />
              ) : (
                pendingProposals.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => navigate('proposal-detail', { id: p.id })}
                    className="w-full text-left flex items-center justify-between p-3 rounded-lg border border-border/60 hover:bg-muted/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-sm truncate">{p.title}</div>
                      <div className="text-xs text-muted-foreground">{p.studentName}</div>
                    </div>
                    <Badge className="bg-accent/15 text-accent-foreground shrink-0">Review</Badge>
                  </button>
                ))
              )}
              <Button variant="outline" className="w-full mt-2" onClick={() => navigate('proposals')}>
                View all proposals
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Faculties tab */}
        <TabsContent value="faculties" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Faculties & Institutes</span>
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
              <CardTitle className="flex items-center justify-between">
                <span>Content</span>
                <Button size="sm" onClick={() => setAddContentOpen(true)}><FileText className="h-3.5 w-3.5 mr-1" /> Create content</Button>
              </CardTitle>
              <CardDescription>Publish news, announcements, and other content to the hub.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" variant="outline" onClick={() => navigate('news')}>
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

      <AddUserDialog
        open={addUserOpen}
        onOpenChange={setAddUserOpen}
        departments={depts}
        onCreated={() => { refetchStudents(); refetchFaculty() }}
      />
      <AddContentDialog
        open={addContentOpen}
        onOpenChange={setAddContentOpen}
        authorName={user?.name ?? 'RUPP Administrator'}
        onCreated={() => {}}
      />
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
        {(ROLE_DISPLAY_LABELS[user.role] ?? user.role).toLowerCase()}
      </Badge>
      <div className="text-xs text-muted-foreground hidden sm:block w-24 text-right">
        {user.departmentId || '—'}
      </div>
      <Button size="sm" variant="ghost" onClick={onProfile}>View</Button>
    </div>
  )
}
