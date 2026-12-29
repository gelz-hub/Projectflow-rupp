'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { BlockTable, DateRow, Empty, Loading, PageBody, PageHeader, Panel, Stat, dateParts } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { daysUntil, dueLabel } from '@/lib/dates'

/** Green bars with their value on top. The last one, now, is black. */
function Bars({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <ol className="flex h-[260px] items-stretch gap-1.5 border-b-3 border-foreground sm:gap-4">
      {items.map((item, i) => (
        <li key={i} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
          <span className="text-[15px] font-bold">{item.value}</span>
          <span
            aria-hidden
            className={`w-full max-w-16 border-3 border-b-0 border-foreground ${i === items.length - 1 ? 'bg-primary' : 'bg-accent'}`}
            style={{ height: item.value === 0 ? 0 : `${(item.value / max) * 180}px`, borderWidth: item.value === 0 ? 0 : undefined }}
          />
          <span className="w-min pb-2 text-center text-[15px] leading-[1.2] sm:w-auto sm:whitespace-nowrap">{item.label}</span>
        </li>
      ))}
    </ol>
  )
}

/* ---------- Student and supervisor: their own work ---------- */

interface ProjectItem { id: string; title: string; status: string; deadline: string }
interface Submission { id: string; status: string; submittedAt: string }

const WEEKS = 6
const WEEK_MS = 7 * 86_400_000

/** Monday of this week and the five before it. */
function weeklyCounts(items: Submission[]) {
  const monday = new Date()
  monday.setHours(0, 0, 0, 0)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return Array.from({ length: WEEKS }, (_, i) => {
    const from = monday.getTime() - (WEEKS - 1 - i) * WEEK_MS
    const { day, month } = dateParts(new Date(from))
    return {
      label: `${day} ${month}`,
      value: items.filter((s) => { const t = +new Date(s.submittedAt); return t >= from && t < from + WEEK_MS }).length,
    }
  })
}

function OwnWork() {
  const { user, navigate } = useAppStore()
  const projects = useFetch<{ items: ProjectItem[] }>('/api/projects?mine=true')
  const reports = useFetch<{ items: Submission[] }>('/api/submissions')
  const supervising = user?.role === 'SUPERVISOR'
  const mine = projects.data?.items ?? []
  const sent = reports.data?.items ?? []
  const running = mine.filter((p) => p.status !== 'COMPLETED').sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
  const late = running.filter((p) => daysUntil(p.deadline) < 0).length
  const next = running.find((p) => daysUntil(p.deadline) >= 0) ?? running[0]

  return (
    <>
      <PageHeader title={supervising ? 'Your projects in numbers' : 'Your progress'} subtitle={supervising ? 'Projects you supervise and reports sent to you' : 'Your projects and the reports you sent'} />
      <PageBody>
        {!projects.data || !reports.data ? (
          projects.error || reports.error ? <Empty title="We could not load your numbers" action={<Button onClick={() => { projects.refetch(); reports.refetch() }}>Try again</Button>} /> : <Loading rows={4} />
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-3">
              <Stat number={running.length} label={running.length === 1 ? 'Project running' : 'Projects running'} />
              <Stat number={late} label={late === 1 ? 'Project behind' : 'Projects behind'} />
              <Stat number={sent.filter((s) => s.status === 'PENDING').length} label={supervising ? 'Reports waiting for you' : 'Reports waiting for an answer'} />
            </div>
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Panel title="Reports sent each week">
                <Bars items={weeklyCounts(sent)} />
              </Panel>
              <Panel title="Next deadline">
                {next ? (
                  <DateRow date={next.deadline} title={next.title} detail={dueLabel(next.deadline)} action="" onClick={() => navigate('project-detail', { id: next.id })} />
                ) : (
                  <p className="text-[17px]">No project has a deadline coming up.</p>
                )}
              </Panel>
            </div>
          </>
        )}
      </PageBody>
    </>
  )
}

/* ---------- Admin: everything ---------- */

interface Campus {
  stats: { students: number; projects: number; departments: number }
  metrics: { submissions: number; pendingReviews: number }
  monthly: { month: string; submissions: number }[]
  statusDist: { name: string; value: number }[]
  deptDist: { name: string; students: number; projects: number; publications: number }[]
}

const STATUS_LABEL: Record<string, string> = { IN_PROGRESS: 'In progress', UNDER_REVIEW: 'Under review', COMPLETED: 'Completed', OVERDUE: 'Overdue' }

function CampusReport() {
  const { data, error, refetch } = useFetch<Campus>('/api/analytics')
  const total = data?.statusDist.reduce((sum, s) => sum + s.value, 0) || 1
  return (
    <>
      <PageHeader title="Reports" subtitle="Projects and reports across the university" />
      <PageBody>
        {!data ? (
          error ? <Empty title="We could not load the numbers" action={<Button onClick={refetch}>Try again</Button>} /> : <Loading rows={5} />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              <Stat number={data.stats.projects} label="Projects" />
              <Stat number={data.stats.students} label="Students with an account" />
              <Stat number={data.metrics.submissions} label="Reports sent" />
              <Stat number={data.metrics.pendingReviews} label="Reports waiting" />
            </div>
            <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Panel title="Reports sent each month">
                <Bars items={data.monthly.slice(-6).map((m) => ({ label: m.month, value: m.submissions }))} />
              </Panel>
              <Panel title="How projects are going">
                {data.statusDist.map((s) => (
                  <div key={s.name} className="flex flex-col gap-1">
                    <div className="flex justify-between text-[17px] font-bold"><span>{STATUS_LABEL[s.name] ?? s.name}</span><span>{s.value}</span></div>
                    <div aria-hidden className="h-6 border-3 border-foreground"><div className={`h-full ${s.name === 'OVERDUE' ? 'bg-primary' : 'bg-accent'}`} style={{ width: `${(s.value / total) * 100}%` }} /></div>
                  </div>
                ))}
              </Panel>
            </div>
            <Panel title="By faculty">
              <BlockTable
                columns={[{ label: 'Faculty', width: '3fr' }, { label: 'Students' }, { label: 'Projects' }, { label: 'Publications' }]}
                rows={data.deptDist.map((d, i) => ({
                  key: `${d.name}-${i}`,
                  cells: [
                    <span key="n" className="font-bold">{d.name}</span>,
                    ...([['students', d.students], ['projects', d.projects], ['publications', d.publications]] as const).map(([word, n]) => (
                      <span key={word}>{n.toLocaleString('en-GB')}<span className="lg:hidden"> {word}</span></span>
                    )),
                  ],
                }))}
              />
            </Panel>
          </>
        )}
      </PageBody>
    </>
  )
}

export function AnalyticsView() {
  const role = useAppStore((s) => s.user?.role)
  return role === 'ADMIN' ? <CampusReport /> : <OwnWork />
}
