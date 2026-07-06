'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  Search,
  LayoutGrid,
  Columns3,
  Bookmark,
  Share2,
  Eye,
  CalendarClock,
  Sparkles,
  FolderKanban,
  Users,
  ArrowRight,
  Plus,
  Filter,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import {
  ProgressRing,
  StatusPill,
  SmartImage,
  EmptyState,
  SectionHeading,
} from '@/components/ui-shared'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { format, formatDistanceToNow, isPast, differenceInDays } from 'date-fns'

/* ---------- helpers ---------- */
interface TeamMember {
  name: string
  avatar: string
}
interface Project {
  id: string
  title: string
  description: string
  coverImage: string
  status: string
  progress: number
  deadline: string
  supervisorName: string
  supervisorAvatar?: string | null
  departmentId?: string | null
  teamMembers?: string | null
  tags?: string | null
  featured?: boolean
}

const parse = <T,>(v: string | null | undefined, fallback: T): T => {
  try {
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}

const STATUS_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'IN_PROGRESS', label: 'In Progress' },
  { id: 'UNDER_REVIEW', label: 'Under Review' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'OVERDUE', label: 'Overdue' },
] as const

const KANBAN_COLUMNS = [
  { id: 'IN_PROGRESS', label: 'In Progress', dot: 'bg-info' },
  { id: 'UNDER_REVIEW', label: 'Under Review', dot: 'bg-warning' },
  { id: 'COMPLETED', label: 'Completed', dot: 'bg-success' },
  { id: 'OVERDUE', label: 'Overdue', dot: 'bg-destructive' },
] as const

function deadlineUrgency(dateStr: string) {
  const d = new Date(dateStr)
  if (isPast(d)) return { tone: 'text-destructive', ring: 'bg-destructive' }
  const days = differenceInDays(d, new Date())
  if (days < 3) return { tone: 'text-destructive', ring: 'bg-destructive' }
  if (days < 7) return { tone: 'text-warning', ring: 'bg-warning' }
  return { tone: 'text-muted-foreground', ring: 'bg-muted-foreground' }
}

/* ---------- Avatar stack ---------- */
function AvatarStack({ members, max = 3 }: { members: TeamMember[]; max?: number }) {
  const visible = members.slice(0, max)
  const overflow = members.length - visible.length
  return (
    <div className="flex items-center -space-x-2">
      {visible.map((m, i) => (
        <Avatar key={i} className="size-7 border-2 border-background">
          {m.avatar ? <AvatarImage src={m.avatar} alt={m.name} /> : null}
          <AvatarFallback className="text-[10px]">
            {m.name
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')}
          </AvatarFallback>
        </Avatar>
      ))}
      {overflow > 0 && (
        <div className="size-7 rounded-full border-2 border-background bg-muted text-[10px] font-medium flex items-center justify-center">
          +{overflow}
        </div>
      )}
    </div>
  )
}

/* ---------- Project card (grid) ---------- */
function ProjectCard({ p, index }: { p: Project; index: number }) {
  const { navigate } = useAppStore()
  const members = parse<TeamMember[]>(p.teamMembers, [])
  const tags = parse<string[]>(p.tags, [])
  const urgency = deadlineUrgency(p.deadline)
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.4) }}
      whileHover={{ y: -6 }}
      className="group"
    >
      <Card className="overflow-hidden p-0 gap-0 hover:shadow-xl hover:border-primary/40 transition-all duration-300">
        {/* Cover */}
        <div className="relative aspect-[16/10] overflow-hidden">
          <SmartImage
            src={p.coverImage}
            alt={p.title}
            className="absolute inset-0 size-full"
            imgClassName="group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0" />
          {/* progress ring top-right */}
          <div className="absolute top-3 right-3 rounded-full bg-background/90 backdrop-blur p-1 shadow-md">
            <ProgressRing value={p.progress} size={48} stroke={4} />
          </div>
          {/* status pill top-left */}
          <div className="absolute top-3 left-3">
            <StatusPill status={p.status} className="backdrop-blur" />
          </div>
          {/* quick actions on hover */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
            <Button
              size="sm"
              onClick={() => navigate('project-detail', { id: p.id })}
              className="bg-primary/95 hover:bg-primary text-primary-foreground"
            >
              <Eye className="size-3.5" /> View Details
            </Button>
            <div className="flex items-center gap-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="secondary"
                    className="size-8 rounded-full bg-background/95 backdrop-blur shadow"
                    onClick={() => toast.success('Bookmarked', { description: p.title })}
                  >
                    <Bookmark className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Bookmark</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="icon"
                    variant="secondary"
                    className="size-8 rounded-full bg-background/95 backdrop-blur shadow"
                    onClick={() => {
                      if (navigator?.clipboard) navigator.clipboard.writeText(p.title)
                      toast.success('Link copied', { description: p.title })
                    }}
                  >
                    <Share2 className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Share</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>
        {/* Body */}
        <CardContent className="p-4 space-y-3">
          <div>
            <h3 className="font-semibold leading-snug line-clamp-1">{p.title}</h3>
            <p className="text-sm text-muted-foreground line-clamp-1">{p.description}</p>
          </div>
          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tags.slice(0, 3).map((t, i) => (
                <Badge key={i} variant="secondary" className="text-[10px] py-0 px-1.5">
                  {t}
                </Badge>
              ))}
            </div>
          )}
          {/* Supervisor */}
          <div className="flex items-center gap-2">
            <Avatar className="size-6">
              {p.supervisorAvatar ? <AvatarImage src={p.supervisorAvatar} alt={p.supervisorName} /> : null}
              <AvatarFallback className="text-[9px]">
                {p.supervisorName.split(' ').map((x) => x[0]).slice(0, 2).join('')}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs text-muted-foreground truncate">{p.supervisorName}</span>
          </div>
          {/* Footer */}
          <div className="flex items-center justify-between pt-1 border-t">
            <div className="flex items-center gap-1.5 text-xs">
              <CalendarClock className={cn('size-3.5', urgency.tone)} />
              <span className={urgency.tone}>
                {format(new Date(p.deadline), 'MMM d')}
              </span>
              <span className="text-muted-foreground">
                · {formatDistanceToNow(new Date(p.deadline), { addSuffix: true })}
              </span>
            </div>
            <AvatarStack members={members} />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

/* ---------- Compact kanban card (draggable) ---------- */
function KanbanCard({ p }: { p: Project }) {
  const { navigate } = useAppStore()
  const members = parse<TeamMember[]>(p.teamMembers, [])
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: p.id,
  })
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => navigate('project-detail', { id: p.id })}
      className="cursor-grab active:cursor-grabbing rounded-lg border bg-card p-3 shadow-sm hover:shadow-md hover:border-primary/40 transition-all"
    >
      <div className="flex items-start gap-2">
        <SmartImage
          src={p.coverImage}
          alt={p.title}
          className="size-12 rounded-md shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-semibold line-clamp-2 leading-tight">{p.title}</h4>
          <div className="mt-1 flex items-center gap-1.5">
            <ProgressRing value={p.progress} size={24} stroke={3} />
            <span className="text-[10px] text-muted-foreground">
              {format(new Date(p.deadline), 'MMM d')}
            </span>
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <AvatarStack members={members} max={2} />
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <Users className="size-3" /> {members.length}
        </div>
      </div>
    </div>
  )
}

/* ---------- Kanban column ---------- */
function KanbanColumn({
  columnId,
  label,
  dot,
  projects,
}: {
  columnId: string
  label: string
  dot: string
  projects: Project[]
}) {
  return (
    <div className="flex-1 min-w-[260px] flex flex-col rounded-xl border bg-muted/30">
      <div className="flex items-center justify-between p-3 border-b">
        <div className="flex items-center gap-2">
          <span className={cn('size-2 rounded-full', dot)} />
          <h3 className="text-sm font-semibold">{label}</h3>
          <Badge variant="secondary" className="text-[10px]">
            {projects.length}
          </Badge>
        </div>
      </div>
      <SortableContext items={projects.map((p) => p.id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 p-2 space-y-2 max-h-[70vh] overflow-y-auto scrollbar-thin">
          {projects.length === 0 ? (
            <div className="text-xs text-muted-foreground text-center py-8">
              Drop projects here
            </div>
          ) : (
            projects.map((p) => <KanbanCard key={p.id} p={p} />)
          )}
        </div>
      </SortableContext>
    </div>
  )
}

/* ---------- Featured strip ---------- */
function FeaturedStrip() {
  const { data } = useFetch<{ items: Project[] }>('/api/projects?featured=true&limit=8', [])
  const items = data?.items ?? []
  const { navigate } = useAppStore()
  if (!items.length) return null
  return (
    <section className="mb-8">
      <SectionHeading
        eyebrow="Spotlight"
        title="Featured Projects"
        description="Hand-picked research initiatives worth exploring."
        className="mb-4"
      />
      <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar -mx-1 px-1">
        {items.map((p, i) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: i * 0.05 }}
            onClick={() => navigate('project-detail', { id: p.id })}
            className="shrink-0 w-[280px] cursor-pointer group"
          >
            <Card className="p-0 gap-0 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
              <div className="relative aspect-[16/10] overflow-hidden">
                <SmartImage
                  src={p.coverImage}
                  alt={p.title}
                  className="absolute inset-0 size-full"
                  imgClassName="group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <Badge className="absolute top-2 left-2 bg-accent text-accent-foreground">
                  <Sparkles className="size-3" /> Featured
                </Badge>
                <div className="absolute bottom-2 left-2 right-2">
                  <h3 className="text-white font-semibold line-clamp-1 drop-shadow">{p.title}</h3>
                  <p className="text-white/80 text-xs line-clamp-1">{p.description}</p>
                </div>
              </div>
              <CardContent className="p-3 flex items-center justify-between">
                <StatusPill status={p.status} />
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <ArrowRight className="size-3 group-hover:translate-x-1 transition-transform" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

/* ---------- Main view ---------- */
export function ProjectsView() {
  const { navigate } = useAppStore()
  const [search, setSearch] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<string>('ALL')
  const [viewMode, setViewMode] = React.useState<'grid' | 'kanban'>('grid')
  const { data, loading, refetch } = useFetch<{ items: Project[] }>('/api/projects', [])
  const items = data?.items ?? []

  // Local mutable copy for kanban DnD
  const [kanbanItems, setKanbanItems] = React.useState<Record<string, Project[]>>({})
  React.useEffect(() => {
    if (!items.length) return
    const grouped: Record<string, Project[]> = {
      IN_PROGRESS: [],
      UNDER_REVIEW: [],
      COMPLETED: [],
      OVERDUE: [],
    }
    for (const p of items) {
      if (grouped[p.status]) grouped[p.status].push(p)
    }
    setKanbanItems(grouped)
  }, [items])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  const filtered = React.useMemo(() => {
    return items.filter((p) => {
      const matchesSearch =
        !search ||
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase())
      const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [items, search, statusFilter])

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over) return
    const activeId = String(active.id)
    const overId = String(over.id)
    // find source column
    let fromCol: string | null = null
    let toCol: string | null = null
    for (const [col, arr] of Object.entries(kanbanItems)) {
      if (arr.some((p) => p.id === activeId)) fromCol = col
      if (arr.some((p) => p.id === overId)) toCol = col
    }
    // dropped onto column header / empty area
    if (!toCol) {
      for (const col of Object.keys(kanbanItems)) {
        if (col === overId) toCol = col
      }
    }
    if (!fromCol || !toCol) return
    if (fromCol === toCol) {
      setKanbanItems((prev) => {
        const arr = [...prev[fromCol]]
        const oldIdx = arr.findIndex((p) => p.id === activeId)
        const newIdx = arr.findIndex((p) => p.id === overId)
        if (oldIdx < 0 || newIdx < 0) return prev
        return { ...prev, [fromCol]: arrayMove(arr, oldIdx, newIdx) }
      })
    } else {
      setKanbanItems((prev) => {
        const fromArr = [...prev[fromCol]]
        const toArr = [...prev[toCol]]
        const idx = fromArr.findIndex((p) => p.id === activeId)
        if (idx < 0) return prev
        const [moved] = fromArr.splice(idx, 1)
        const overIdx = toArr.findIndex((p) => p.id === overId)
        if (overIdx >= 0) toArr.splice(overIdx, 0, moved)
        else toArr.push(moved)
        return { ...prev, [fromCol]: fromArr, [toCol]: toArr }
      })
      toast.success('Project moved', { description: `${fromCol} → ${toCol}` })
      // Persist status change to the database
      fetch(`/api/projects/${activeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: toCol }),
      })
        .then((res) => {
          if (!res.ok) throw new Error('Failed')
        })
        .catch(() => {
          toast.error('Failed to save — reverting')
          refetch()
        })
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Hero header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8"
      >
        <SectionHeading
          eyebrow="Workspace"
          title="Projects"
          description="Track research projects, deadlines, and team progress at a glance."
          className="mb-5"
        />
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search projects by title or description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <Filter className="size-4 text-muted-foreground shrink-0" />
            <Tabs value={statusFilter} onValueChange={setStatusFilter}>
              <TabsList className="h-9">
                {STATUS_FILTERS.map((s) => (
                  <TabsTrigger key={s.id} value={s.id} className="text-xs">
                    {s.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
          <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'grid' | 'kanban')}>
            <TabsList className="h-9">
              <TabsTrigger value="grid" className="text-xs">
                <LayoutGrid className="size-3.5" /> Grid
              </TabsTrigger>
              <TabsTrigger value="kanban" className="text-xs">
                <Columns3 className="size-3.5" /> Kanban
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <Button onClick={() => toast.info('Coming soon', { description: 'New project creation form' })}>
            <Plus className="size-4" /> New
          </Button>
        </div>
      </motion.div>

      {/* Featured strip */}
      <FeaturedStrip />

      {/* Loading state */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-0 gap-0 overflow-hidden">
              <div className="aspect-[16/10] animate-shimmer" />
              <CardContent className="p-4 space-y-3">
                <div className="h-4 w-3/4 bg-muted rounded animate-shimmer" />
                <div className="h-3 w-full bg-muted rounded animate-shimmer" />
                <div className="h-3 w-1/2 bg-muted rounded animate-shimmer" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && filtered.length === 0 && (
        <EmptyState
          icon={<FolderKanban className="size-16" />}
          title="No projects found"
          description="Try adjusting your search or filters, or create a new project to get started."
          action={
            <Button onClick={() => navigate('dashboard')}>
              <ArrowRight className="size-4" /> Back to Dashboard
            </Button>
          }
          className="my-16"
        />
      )}

      {/* Grid view */}
      {!loading && viewMode === 'grid' && filtered.length > 0 && (
        <motion.div
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {filtered.map((p, i) => (
            <ProjectCard key={p.id} p={p} index={i} />
          ))}
        </motion.div>
      )}

      {/* Kanban view */}
      {!loading && viewMode === 'kanban' && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
            {KANBAN_COLUMNS.map((col) => (
              <KanbanColumn
                key={col.id}
                columnId={col.id}
                label={col.label}
                dot={col.dot}
                projects={
                  kanbanItems[col.id]?.filter((p) => {
                    const matchesSearch =
                      !search ||
                      p.title.toLowerCase().includes(search.toLowerCase())
                    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter
                    return matchesSearch && matchesStatus
                  }) ?? []
                }
              />
            ))}
          </div>
        </DndContext>
      )}
    </div>
  )
}

export default ProjectsView
