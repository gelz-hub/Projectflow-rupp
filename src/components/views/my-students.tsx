'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { useMessagePerson } from '@/hooks/use-message-person'
import { BlockTable, BlockTabs, Empty, Loading, PageBody, PageHeader, Person, Status } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { daysUntil, dueLabel } from '@/lib/dates'
import { parseJson } from '@/lib/utils'

interface Student { id: string; name: string; email: string; avatar: string | null; role: string }
interface Project { id: string; title: string; status: string; deadline: string; supervisorId: string | null; supervisorName: string; teamType: string; teamMembers: string | null; members: { studentId: string }[] }

type Filter = 'all' | 'late' | 'ontime'

export function MyStudentsView() {
  const { user, navigate } = useAppStore()
  const { messagePerson, opening } = useMessagePerson()
  const [filter, setFilter] = React.useState<Filter>('all')
  const [q, setQ] = React.useState('')

  const { data: students, loading: loadingStudents } = useFetch<{ items: Student[] }>(user ? `/api/users?role=STUDENT&supervisorId=${user.id}&limit=100` : null)
  const { data: projects, loading: loadingProjects } = useFetch<{ items: Project[] }>('/api/projects?myStudents=true&limit=100')
  const loading = loadingStudents || loadingProjects

  // One row for each project of a student, or one row without a project.
  const rows = (students?.items ?? []).flatMap((s) => {
    const own = projects?.items.filter((p) => p.members.some((m) => m.studentId === s.id)) ?? []
    return (own.length > 0 ? own : [undefined]).map((project) => ({
      ...s,
      project,
      late: !!project && project.status !== 'COMPLETED' && daysUntil(project.deadline) < 0,
      size: parseJson<unknown[]>(project?.teamMembers, []).length,
    }))
  })
  // Two students with the same name are told apart by their email address.
  const sameName = (s: Student) => (students?.items ?? []).some((o) => o.id !== s.id && o.name === s.name)
  const studentCount = students?.items.length ?? 0
  const late = rows.filter((r) => r.late)
  const onTime = rows.filter((r) => r.project && !r.late)
  const shown = (filter === 'late' ? late : filter === 'ontime' ? onTime : rows).filter((r) => r.name.toLowerCase().includes(q.trim().toLowerCase()))
  const projectCount = new Set(rows.flatMap((r) => (r.project ? [r.project.id] : []))).size

  return (
    <>
      <PageHeader
        title="Assigned students"
        subtitle={loading ? undefined : `${studentCount} ${studentCount === 1 ? 'student' : 'students'} in ${projectCount} ${projectCount === 1 ? 'project' : 'projects'}`}
      />
      <PageBody>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BlockTabs
            label="Which students"
            value={filter}
            onChange={setFilter}
            options={[{ value: 'all', label: 'All', count: rows.length }, { value: 'late', label: 'Late', count: late.length }, { value: 'ontime', label: 'On time', count: onTime.length }]}
          />
          <Input aria-label="Find a student" placeholder="Find a student" value={q} onChange={(e) => setQ(e.target.value)} className="w-full md:w-[320px]" />
        </div>
        {loading ? <Loading rows={5} /> : shown.length === 0 ? (
          <Empty
            title={rows.length === 0 ? 'No students yet' : 'No student found'}
            description={rows.length === 0 ? 'Students appear here when they are assigned to you.' : 'Try another name or choose All.'}
          />
        ) : (
          <BlockTable
            columns={[{ label: 'Student', width: '1.4fr' }, { label: 'Project', width: '1.8fr' }, { label: 'Works', width: '110px' }, { label: 'Deadline', width: '120px' }, { label: 'Status', width: '150px' }, { label: '', width: '120px' }]}
            rows={shown.map((r) => ({
              key: `${r.id} ${r.project?.id ?? ''}`,
              cells: [
                <Person key="n" name={r.name} avatar={r.avatar} detail={sameName(r) ? r.email : undefined} onClick={() => navigate('student-profile', { id: r.id })} />,
                r.project
                  ? (
                    <span key="p">
                      <button className="text-left hover:underline" onClick={() => navigate('project-detail', { id: r.project!.id })}>{r.project.title}</button>
                      {r.project.supervisorId !== user?.id && <span className="block text-[15px]">With {r.project.supervisorName}</span>}
                    </span>
                  )
                  : 'No project yet',
                r.project ? (r.project.teamType === 'TEAM' ? `Team of ${r.size}` : 'Solo') : '',
                r.project ? format(new Date(r.project.deadline), 'EEE d MMM') : '',
                !r.project ? <Status key="s" tone="draft">Not started</Status>
                  : r.project.status === 'COMPLETED' ? <Status key="s" tone="good">Finished</Status>
                    : r.late ? <Status key="s" tone="action">{dueLabel(r.project.deadline)}</Status>
                      : <Status key="s" tone="good">On time</Status>,
                <Button key="m" size="sm" variant="outline" disabled={opening} onClick={() => messagePerson(r)}>Message</Button>,
              ],
            }))}
          />
        )}
      </PageBody>
    </>
  )
}
