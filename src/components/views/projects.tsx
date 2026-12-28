'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { BlockTabs, Empty, Loading, PageBody, PageHeader } from '@/components/blocks'
import { StatusPill } from '@/components/ui-shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ProjectFormDialog } from '@/components/views/project-form-dialog'
import { dueLabel } from '@/lib/dates'
import { cn, parseJson } from '@/lib/utils'

interface Project {
  id: string; title: string; description: string; status: string; deadline: string
  supervisorId?: string | null; supervisorName: string; teamType: string; teamMembers?: string | null
}

const STATUSES = [
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'UNDER_REVIEW', label: 'Under review' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'OVERDUE', label: 'Overdue' },
]

const teamOf = (p: Project) => (p.teamType === 'TEAM' ? `Team of ${parseJson<unknown[]>(p.teamMembers, []).length}` : 'Solo')

function ProjectCard({ p }: { p: Project }) {
  const { navigate } = useAppStore()
  return (
    <button onClick={() => navigate('project-detail', { id: p.id })} className="flex min-w-0 flex-col gap-3 border-6 border-foreground bg-card p-6 text-left hover:[&_.link]:decoration-[3px]">
      <StatusPill status={p.status} />
      <span className="display-s break-words">{p.title}</span>
      <span className="line-clamp-3 flex-1 text-[17px]">{p.description}</span>
      <span className="mt-2 text-[17px]"><strong>{p.supervisorName}</strong><br />{teamOf(p)}</span>
      <span className="link w-fit">Open</span>
    </button>
  )
}

/* ---------- Board: drag a project to change its status ---------- */

function BoardCard({ p, canMove }: { p: Project; canMove: boolean }) {
  const { navigate } = useAppStore()
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: p.id, disabled: !canMove })
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined}
      onClick={() => navigate('project-detail', { id: p.id })}
      onKeyDown={(e) => e.key === 'Enter' && navigate('project-detail', { id: p.id })}
      className={cn('flex flex-col gap-1 border-3 border-foreground bg-card p-4 hover:underline', canMove ? 'cursor-grab' : 'cursor-pointer', isDragging && 'relative z-10 cursor-grabbing bg-accent')}
    >
      <span className="text-[17px] leading-[1.3] font-bold break-words">{p.title}</span>
      <span className="text-[15px]">{p.supervisorName}</span>
      {p.status !== 'COMPLETED' && <span className="text-[15px]">{dueLabel(p.deadline)}</span>}
    </div>
  )
}

function BoardColumn({ id, label, children, count }: { id: string; label: string; count: number; children: React.ReactNode }) {
  // Nobody sets "overdue": a project gets there when its deadline passes.
  const { setNodeRef, isOver } = useDroppable({ id, disabled: id === 'OVERDUE' })
  return (
    <section ref={setNodeRef} className={cn('flex min-w-[260px] flex-1 flex-col gap-3 border-3 border-foreground p-4', isOver && 'border-6 p-[13px]')}>
      <h2 className="display-xs">{label} {count}</h2>
      {children}
    </section>
  )
}

function Board({ projects, onMove, canMove }: { projects: Project[]; onMove: (p: Project, status: string) => void; canMove: (p: Project) => boolean }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const p = projects.find((x) => x.id === active.id)
    if (p && over && over.id !== p.status) onMove(p, String(over.id))
  }
  return (
    <>
      <p className="text-[17px]">Drag a project to another column to change its status. A project becomes overdue by itself when its deadline passes. You can also change it with “Edit project”.</p>
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="flex items-stretch gap-4 overflow-x-auto pb-2">
          {STATUSES.map((s) => {
            const items = projects.filter((p) => p.status === s.value)
            return (
              <BoardColumn key={s.value} id={s.value} label={s.label} count={items.length}>
                {items.map((p) => <BoardCard key={p.id} p={p} canMove={canMove(p)} />)}
              </BoardColumn>
            )
          })}
        </div>
      </DndContext>
    </>
  )
}

/* ---------- Screen ---------- */

export function ProjectsView() {
  const { user } = useAppStore()
  const { data, error, refetch, setData } = useFetch<{ items: Project[] }>('/api/projects?limit=100')
  const [status, setStatus] = React.useState('ALL')
  const [search, setSearch] = React.useState('')
  const [board, setBoard] = React.useState(false)
  const [creating, setCreating] = React.useState(false)
  // Mirrors the server: supervisors and admins create projects, and a
  // supervisor only changes the projects they supervise.
  const canCreate = user?.role === 'SUPERVISOR' || user?.role === 'ADMIN'
  const canMove = (p: Project) => user?.role === 'ADMIN' || (user?.role === 'SUPERVISOR' && p.supervisorId === user.id)

  const all = data?.items ?? []
  const q = search.trim().toLowerCase()
  const found = all.filter((p) => !q || `${p.title} ${p.description} ${p.supervisorName}`.toLowerCase().includes(q))
  const shown = status === 'ALL' || board ? found : found.filter((p) => p.status === status)

  async function move(p: Project, next: string) {
    if (p.status === 'OVERDUE' && next !== 'COMPLETED') {
      toast.info('This project is past its deadline', { description: 'Open it and move the deadline, or move it to Completed when it is finished.' })
      return
    }
    const setStatusOf = (value: string) => setData((d) => d && { ...d, items: d.items.map((x) => (x.id === p.id ? { ...x, status: value } : x)) })
    setStatusOf(next)
    try {
      const res = await fetch(`/api/projects/${p.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) })
      if (!res.ok) throw new Error()
      // Reopening a finished project can make it overdue.
      setStatusOf((await res.json()).item.status)
      toast.success('Status changed')
    } catch {
      setStatusOf(p.status)
      toast.error('Could not change the status')
    }
  }

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle={canCreate ? 'Every project at the university' : 'Ideas and results from other students'}
        actions={
          canCreate && (
            <>
              <Button variant="outline" onClick={() => setBoard((b) => !b)}>{board ? 'Show as cards' : 'Show as board'}</Button>
              <Button onClick={() => setCreating(true)}>New project</Button>
            </>
          )
        }
      />
      <PageBody>
        <div className="flex flex-col gap-4">
          {!board && <BlockTabs label="Show projects" value={status} onChange={setStatus} options={[{ value: 'ALL', label: 'All' }, ...STATUSES]} />}
          <Input className="md:max-w-[360px]" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a project" aria-label="Find a project" />
        </div>
        {error ? (
          <Empty title="We could not load the projects" action={<Button onClick={refetch}>Try again</Button>} />
        ) : !data ? (
          <Loading rows={4} />
        ) : shown.length === 0 ? (
          <Empty title="No projects found" action={<Button variant="outline" onClick={() => { setSearch(''); setStatus('ALL') }}>Show all projects</Button>} />
        ) : board ? (
          <Board projects={shown} onMove={move} canMove={canMove} />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{shown.map((p) => <ProjectCard key={p.id} p={p} />)}</div>
        )}
      </PageBody>
      {canCreate && <ProjectFormDialog open={creating} onOpenChange={setCreating} mode="create" onSaved={refetch} />}
    </>
  )
}
