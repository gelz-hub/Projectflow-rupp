'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Search, MessageSquare, UserPlus, GraduationCap, Users, BookOpen } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { FACULTY_ROLE_LABEL } from '@/lib/constants'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SmartImage, EmptyState } from '@/components/ui-shared'
import { parseJson } from '@/lib/utils'

interface UserItem {
  id: string; name: string; avatar: string; role: string; title: string
  bio: string; coverImage: string; departmentId: string
  skills: string; languages: string
}

type Category = 'ALL' | 'STUDENT' | 'SUPERVISOR' | 'FACULTY'

/** Role display metadata for the directory — kept local since `FACULTY` isn't part of the app-wide `Role` union in src/lib/store.ts. */
const ROLE_META: Record<string, { label: string; className: string }> = {
  STUDENT: { label: 'Student', className: 'bg-info/15 text-info' },
  SUPERVISOR: { label: 'Supervisor', className: 'bg-accent/15 text-accent-foreground' },
  FACULTY: { label: FACULTY_ROLE_LABEL, className: 'bg-muted text-muted-foreground' },
}

const CATEGORY_TABS: { value: Category; label: string; icon: typeof Users }[] = [
  { value: 'ALL', label: 'All people', icon: Users },
  { value: 'STUDENT', label: 'Students', icon: GraduationCap },
  { value: 'SUPERVISOR', label: 'Supervisors', icon: Users },
  { value: 'FACULTY', label: `${FACULTY_ROLE_LABEL}s`, icon: BookOpen },
]

function UserCard({ u }: { u: UserItem }) {
  const { navigate } = useAppStore()
  // Skills are stored as a JSON string, but the shape isn't consistent across
  // seed sources: some users have `{ name, level }[]`, others (the older
  // generic seed's faculty rows) have a plain `string[]`. Normalize both so
  // every badge gets a real label and a stable key instead of `s.name` being
  // `undefined` for the plain-string rows.
  const skills = parseJson<Array<{ name: string; level: number } | string>>(u.skills, []).map((s) =>
    typeof s === 'string' ? { name: s } : s
  )
  const meta = ROLE_META[u.role] ?? { label: u.role, className: 'bg-muted text-muted-foreground' }
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      onClick={() => navigate('student-profile', { id: u.id })}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('student-profile', { id: u.id }) } }}
      className="text-left group cursor-pointer"
    >
      <Card className="overflow-hidden h-full hover:shadow-lg hover:-translate-y-1 transition-all duration-300 border-border/60">
        <div className="relative h-20">
          <SmartImage src={u.coverImage} alt={u.name} className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/40 to-transparent" />
          <Badge className={'absolute top-2 right-2 text-[10px] py-0 h-5 shadow-sm ' + meta.className}>{meta.label}</Badge>
        </div>
        <CardContent className="p-4 pt-0 -mt-10">
          <Avatar className="h-16 w-16 ring-4 ring-card mb-2">
            <AvatarImage src={u.avatar} />
            <AvatarFallback>{u.name[0]}</AvatarFallback>
          </Avatar>
          <div className="font-semibold group-hover:text-primary transition-colors">{u.name}</div>
          <div className="text-xs text-muted-foreground">{u.title} · {u.departmentId}</div>
          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{u.bio}</p>
          {skills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {skills.slice(0, 3).map((s) => (
                <Badge key={s.name} variant="secondary" className="text-[10px] py-0 h-5">{s.name}</Badge>
              ))}
            </div>
          )}
          <div className="mt-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button size="sm" variant="outline" className="h-7 text-xs flex-1">
              <MessageSquare className="h-3 w-3 mr-1" /> Message
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs">
              <UserPlus className="h-3 w-3" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export function StudentsView() {
  const [category, setCategory] = React.useState<Category>('ALL')
  const [q, setQ] = React.useState('')

  // Fetched independently (the API has no multi-role filter) and merged client-side —
  // this is what makes "All people" a real combined view rather than just students,
  // so a search for "Sarah" finds her whether she's a student or a supervisor.
  const { data: studentsData, loading: studentsLoading } = useFetch<{ items: UserItem[] }>('/api/users?role=STUDENT')
  const { data: supervisorsData, loading: supervisorsLoading } = useFetch<{ items: UserItem[] }>('/api/users?role=SUPERVISOR')
  const { data: facultyData, loading: facultyLoading } = useFetch<{ items: UserItem[] }>('/api/users?role=FACULTY')
  const loading = studentsLoading || supervisorsLoading || facultyLoading

  const byCategory: Record<Category, UserItem[]> = {
    ALL: [...(studentsData?.items ?? []), ...(supervisorsData?.items ?? []), ...(facultyData?.items ?? [])],
    STUDENT: studentsData?.items ?? [],
    SUPERVISOR: supervisorsData?.items ?? [],
    FACULTY: facultyData?.items ?? [],
  }

  const items = byCategory[category].filter((u) => u.name.toLowerCase().includes(q.toLowerCase()))
  const categoryLabel = CATEGORY_TABS.find((t) => t.value === category)!.label

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <span>Home</span><span>/</span><span className="text-foreground">People</span>
        </div>
        <h1 className="saas-page-title">People directory</h1>
        <p className="mt-2 text-muted-foreground max-w-2xl">
          Find students, supervisors, and lecturers across departments. Search by name — role is shown on every result, so you never have to guess which tab someone is in.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:items-center">
          <Tabs value={category} onValueChange={(v) => setCategory(v as Category)}>
            <TabsList>
              {CATEGORY_TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value} className="gap-1.5">
                  <t.icon className="h-3.5 w-3.5" /> {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name — students, supervisors, and lecturers…"
              className="pl-9"
            />
          </div>
        </div>
      </motion.div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {loading && Array.from({ length: 8 }).map((_, i) => (
          <Card key={i} className="overflow-hidden">
            <div className="h-20 animate-shimmer" />
            <CardContent className="p-4 pt-0 -mt-10">
              <div className="h-16 w-16 rounded-full bg-muted animate-shimmer mb-2" />
              <div className="h-4 w-2/3 bg-muted rounded animate-shimmer mb-2" />
              <div className="h-3 w-full bg-muted rounded animate-shimmer" />
            </CardContent>
          </Card>
        ))}
        {!loading && items.map((u) => <UserCard key={u.id} u={u} />)}
      </div>

      {!loading && items.length === 0 && (
        <EmptyState
          title="No matches found"
          description={
            q
              ? `No one named "${q}" was found${category !== 'ALL' ? ` in ${categoryLabel}` : ''}. Try “All people” or a different name.`
              : `There's no one in ${categoryLabel} yet.`
          }
          action={q ? <Button onClick={() => setQ('')}>Clear search</Button> : undefined}
        />
      )}
    </div>
  )
}
