'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { Search, MessageSquare, UserPlus, MapPin, Github, Linkedin } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SmartImage, EmptyState } from '@/components/ui-shared'

interface UserItem {
  id: string; name: string; avatar: string; role: string; title: string
  bio: string; coverImage: string; departmentId: string
  skills: string; languages: string
}

const parse = <T,>(v: string | null | undefined, fallback: T): T => {
  try { return v ? JSON.parse(v) as T : fallback } catch { return fallback }
}

function UserCard({ u }: { u: UserItem }) {
  const { navigate } = useAppStore()
  const skills = parse<{ name: string; level: number }[]>(u.skills, [])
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
  const [role, setRole] = React.useState<'STUDENT' | 'FACULTY'>('STUDENT')
  const [q, setQ] = React.useState('')
  const { data, loading } = useFetch<{ items: UserItem[] }>(`/api/users?role=${role}`)
  const items = (data?.items ?? []).filter((u) => u.name.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <span>Home</span><span>/</span><span className="text-foreground">{role === 'STUDENT' ? 'Students' : 'Faculty'}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">People directory</h1>
        <p className="mt-2 text-muted-foreground max-w-2xl">
          Connect with students and faculty across departments. Click any profile to see their portfolio, projects, and publications.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:items-center">
          <Tabs value={role} onValueChange={(v) => setRole(v as 'STUDENT' | 'FACULTY')}>
            <TabsList>
              <TabsTrigger value="STUDENT">Students</TabsTrigger>
              <TabsTrigger value="FACULTY">Faculty</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${role.toLowerCase()}…`} className="pl-9" />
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
        {items.map((u) => <UserCard key={u.id} u={u} />)}
      </div>

      {!loading && items.length === 0 && (
        <EmptyState
          title="No matches found"
          description={`We couldn't find any ${role.toLowerCase()} matching your search. Try a different query.`}
          action={<Button onClick={() => setQ('')}>Clear search</Button>}
        />
      )}
    </div>
  )
}
