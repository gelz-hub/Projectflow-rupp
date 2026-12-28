'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { FACULTY_ROLE_LABEL } from '@/lib/constants'
import { SharedScreen } from '@/components/app/marketing-shell'
import { DateRow, Empty, Loading, Panel, Person, dateParts } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { parseJson } from '@/lib/utils'

interface DepartmentData {
  item: { id: string; name: string; description: string; mission: string }
  faculty: { id: string; name: string; avatar: string | null; title: string | null }[]
  projects: { id: string; title: string; deadline: string; supervisorName: string; teamMembers: string | null }[]
  news: { id: string; title: string; createdAt: string }[]
}

export function DepartmentDetailView() {
  const { params, navigate, user } = useAppStore()
  const url = params.id ? `/api/departments/${params.id}` : null
  const { data, loading, error } = useFetch<DepartmentData>(url, [url])

  if (!data) {
    return (
      <SharedScreen title="Faculty">
        {loading && !error ? <Loading rows={4} /> : <Empty title="We could not find this faculty" action={<Button onClick={() => navigate('departments')}>See all faculties</Button>} />}
      </SharedScreen>
    )
  }
  const { item, faculty, projects, news } = data

  return (
    <SharedScreen title={item.name} intro={item.description} actions={<Button variant="outline" onClick={() => navigate('departments')}>All faculties</Button>}>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-10">
          <section className="flex flex-col gap-4">
            <h2 className="display-s">{FACULTY_ROLE_LABEL}s</h2>
            {faculty.length === 0 ? (
              <p className="text-[17px]">Nobody is listed here yet.</p>
            ) : (
              <ul className="divide-y-3 divide-foreground border-y-3 border-foreground">
                {faculty.map((f) => (
                  <li key={f.id} className="py-3">
                    <Person name={f.name} avatar={f.avatar} detail={f.title} onClick={user ? () => navigate('student-profile', { id: f.id }) : undefined} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          {projects.length > 0 && (
            <section className="flex flex-col gap-4">
              <h2 className="display-s">Projects</h2>
              {projects.map((p) => {
                const team = parseJson<unknown[]>(p.teamMembers, []).length
                return (
                  <DateRow
                    key={p.id}
                    date={p.deadline}
                    title={p.title}
                    detail={`${team > 1 ? `Team of ${team}` : 'Solo'}, supervised by ${p.supervisorName}`}
                    onClick={user ? () => navigate('project-detail', { id: p.id }) : undefined}
                  />
                )
              })}
            </section>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <Panel title="Mission"><p className="text-[17px]">{item.mission}</p></Panel>
          {!user && (
            <Panel title="Your project">
              <p className="text-[17px]">Sign in to message a supervisor and start your proposal.</p>
              <Button className="w-fit" onClick={() => navigate('login')}>Sign in</Button>
            </Panel>
          )}
          {news.length > 0 && (
            <Panel title="News">
              <ul className="flex flex-col gap-4">
                {news.map((n) => {
                  const d = dateParts(n.createdAt)
                  return (
                    <li key={n.id}>
                      <button className="text-left hover:underline" onClick={() => navigate('news-detail', { id: n.id })}>
                        <span className="block text-[17px] leading-[1.3] font-bold">{n.title}</span>
                        <span className="text-[15px]">{d.day} {d.monthLong} {d.year}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </SharedScreen>
  )
}
