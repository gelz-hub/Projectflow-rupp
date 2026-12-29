'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { useMessagePerson } from '@/hooks/use-message-person'
import { FACULTY_ROLE_LABEL } from '@/lib/constants'
import { BlockTabs, Empty, Loading, PageBody, PageHeader, Person } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { parseJson } from '@/lib/utils'

interface UserItem {
  id: string; name: string; avatar: string | null; role: string; title: string | null
  bio: string | null; departmentId: string | null; skills: string | null
}

type Category = 'ALL' | 'SUPERVISOR' | 'STUDENT' | 'FACULTY'

const ROLE_LABEL: Record<string, string> = { STUDENT: 'Student', SUPERVISOR: 'Supervisor', FACULTY: FACULTY_ROLE_LABEL }

function UserCard({ u }: { u: UserItem }) {
  const { user, navigate } = useAppStore()
  const { messagePerson, opening } = useMessagePerson()
  // Older accounts store skills as plain strings, newer ones as { name, level }.
  const skills = parseJson<({ name: string } | string)[]>(u.skills, []).map((s) => (typeof s === 'string' ? s : s.name)).filter(Boolean)
  const about = skills.length > 0 ? skills.slice(0, 3).join(', ') : u.bio
  return (
    <article className="flex min-w-0 flex-col gap-4 border-6 border-foreground bg-card p-5">
      <Person name={u.name} avatar={u.avatar} detail={[ROLE_LABEL[u.role] ?? u.role, u.departmentId?.toUpperCase()].filter(Boolean).join(', ')} />
      <p className="line-clamp-2 flex-1 text-[17px]">{about || u.title}</p>
      <div className="flex flex-wrap items-center gap-5">
        {u.id !== user?.id && <Button variant="outline" disabled={opening} onClick={() => messagePerson(u)}>Message</Button>}
        <button className="link min-h-11" onClick={() => navigate('student-profile', { id: u.id })}>Profile</button>
      </div>
    </article>
  )
}

export function StudentsView() {
  const [category, setCategory] = React.useState<Category>('ALL')
  const [q, setQ] = React.useState('')

  // The API filters by one role at a time, so the lists are joined here.
  const students = useFetch<{ items: UserItem[] }>('/api/users?role=STUDENT&limit=100')
  const supervisors = useFetch<{ items: UserItem[] }>('/api/users?role=SUPERVISOR&limit=100')
  const faculty = useFetch<{ items: UserItem[] }>('/api/users?role=FACULTY&limit=100')
  const loading = students.loading || supervisors.loading || faculty.loading

  const lists: Record<Exclude<Category, 'ALL'>, UserItem[]> = {
    SUPERVISOR: supervisors.data?.items ?? [],
    STUDENT: students.data?.items ?? [],
    FACULTY: faculty.data?.items ?? [],
  }
  const all = [...lists.SUPERVISOR, ...lists.STUDENT, ...lists.FACULTY]
  const items = (category === 'ALL' ? all : lists[category]).filter((u) => u.name.toLowerCase().includes(q.trim().toLowerCase()))
  const options: { value: Category; label: string }[] = [
    { value: 'ALL', label: 'Everyone' },
    { value: 'SUPERVISOR', label: 'Supervisors' },
    { value: 'STUDENT', label: 'Students' },
    ...(lists.FACULTY.length > 0 ? [{ value: 'FACULTY' as const, label: `${FACULTY_ROLE_LABEL}s` }] : []),
  ]

  return (
    <>
      <PageHeader title="People" subtitle="Find a supervisor, a teammate or a lecturer" />
      <PageBody>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BlockTabs label="Which people" value={category} onChange={setCategory} options={options} />
          <Input aria-label="Find a person" placeholder="Find a person" value={q} onChange={(e) => setQ(e.target.value)} className="w-full md:w-[320px]" />
        </div>
        {loading ? <Loading rows={5} /> : items.length === 0 ? (
          <Empty title="Nobody found" description="Try another name or choose Everyone." action={q && <Button onClick={() => { setQ(''); setCategory('ALL') }}>Show everyone</Button>} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
            {items.map((u) => <UserCard key={u.id} u={u} />)}
          </div>
        )}
      </PageBody>
    </>
  )
}
