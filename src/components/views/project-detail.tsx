'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Bookmark,
  Share2,
  Pencil,
  MoreHorizontal,
  CalendarClock,
  Users,
  FileText,
  CheckCircle2,
  CalendarDays,
  Flag,
  Video,
  Trophy,
  Upload,
  Download,
  File as FileIcon,
  Send,
  ChevronRight,
  Link2,
  MapPin,
  Briefcase,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { ProgressRing, StatusPill, SmartImage, EmptyState } from '@/components/ui-shared'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog'
import { cn, parseJson } from '@/lib/utils'
import { ProjectFormDialog } from '@/components/views/project-form-dialog'
import { ProjectScore } from '@/components/project/project-score'
import { TeamDialog } from '@/components/project/team-dialog'
import type { Member, ScoringMode, TeamType } from '@/lib/scoring'
import { format, formatDistanceToNow, differenceInDays } from 'date-fns'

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
  supervisorId?: string | null
  supervisorName: string
  supervisorAvatar?: string | null
  departmentId?: string | null
  teamMembers?: string | null
  teamType: TeamType
  scoringMode: ScoringMode
  tags?: string | null
  featured?: boolean
  archived?: boolean
  createdAt?: string
}

/* ---------- Timeline model ---------- */
type MilestoneStatus = 'completed' | 'current' | 'future'
interface Milestone {
  id: string
  title: string
  icon: React.ReactNode
  status: MilestoneStatus
  date: string
  description: string
  attachments?: { name: string; size: string }[]
  comments?: { author: string; body: string }[]
  recurring?: boolean
}

function buildTimeline(progress: number, deadlineISO: string, createdAt?: string): Milestone[] {
  const now = Date.now()
  const start = createdAt ? new Date(createdAt).getTime() : now - 90 * 86400000
  const span = Math.max(deadlineISO ? new Date(deadlineISO).getTime() - start : 90 * 86400000, 30 * 86400000)
  const stepMs = span / 8
  const at = (i: number) => new Date(start + i * stepMs).toISOString()
  // progress 0..100 → index of "current" milestone
  // milestones: proposal-submitted(0), proposal-approved(1), weekly-report(2), supervisor-meeting(3),
  // midpoint-review(4), final-report(5), defense-scheduled(6), defense-completed(7), project-completed(8)
  const currentIndex = Math.min(8, Math.floor((progress / 100) * 9))

  const base: Omit<Milestone, 'status'>[] = [
    {
      id: 'proposal-submitted',
      title: 'Proposal Submitted',
      icon: <FileText className="size-4" />,
      date: at(0),
      description: 'Initial project proposal was submitted to the department review committee.',
      attachments: [{ name: 'proposal_v1.pdf', size: '420 KB' }],
      comments: [{ author: 'Dr. Supervisor', body: 'Looks comprehensive. Please add a related work section.' }],
    },
    {
      id: 'proposal-approved',
      title: 'Proposal Approved',
      icon: <CheckCircle2 className="size-4" />,
      date: at(1),
      description: 'Committee reviewed and approved the proposal with minor revisions.',
      attachments: [{ name: 'approval_letter.pdf', size: '120 KB' }],
    },
    {
      id: 'weekly-report',
      title: 'Weekly Report',
      icon: <FileText className="size-4" />,
      date: at(2),
      description: 'Recurring weekly progress report submitted and acknowledged.',
      recurring: true,
      comments: [{ author: 'Alex Morgan', body: 'Blocked on dataset access — escalated.' }],
    },
    {
      id: 'supervisor-meeting',
      title: 'Supervisor Meeting',
      icon: <CalendarDays className="size-4" />,
      date: at(3),
      description: 'Recurring 1:1 with supervisor to align on direction and unblock items.',
      recurring: true,
      attachments: [{ name: 'meeting_notes.docx', size: '88 KB' }],
    },
    {
      id: 'midpoint-review',
      title: 'Midpoint Review',
      icon: <Flag className="size-4" />,
      date: at(4),
      description: 'Midpoint review with the committee — progress, risks, and next steps.',
      attachments: [{ name: 'midpoint_review.pptx', size: '2.4 MB' }],
      comments: [
        { author: 'Prof. Marcus Lin', body: 'Solid progress. Pivot slightly toward the edge case analysis.' },
      ],
    },
    {
      id: 'final-report',
      title: 'Final Report Submitted',
      icon: <FileText className="size-4" />,
      date: at(5),
      description: 'Final comprehensive report including results, evaluation, and discussion.',
      attachments: [{ name: 'final_report.pdf', size: '3.1 MB' }],
    },
    {
      id: 'defense-scheduled',
      title: 'Defense Scheduled',
      icon: <CalendarClock className="size-4" />,
      date: at(6),
      description: 'Oral defense scheduled with the examination panel.',
    },
    {
      id: 'defense-completed',
      title: 'Defense Completed',
      icon: <Video className="size-4" />,
      date: at(7),
      description: 'Defense presentation delivered and Q&A completed.',
    },
    {
      id: 'project-completed',
      title: 'Project Completed',
      icon: <Trophy className="size-4" />,
      date: at(8),
      description: 'Project formally closed, archival package delivered to the department.',
    },
  ]

  return base.map((m, i) => ({
    ...m,
    status: i < currentIndex ? 'completed' : i === currentIndex ? 'current' : 'future',
  }))
}

/* ---------- Timeline node ---------- */
function TimelineNode({
  m,
  index,
  expanded,
  onToggle,
}: {
  m: Milestone
  index: number
  expanded: boolean
  onToggle: () => void
}) {
  const isDone = m.status === 'completed'
  const isCurrent = m.status === 'current'
  const isFuture = m.status === 'future'
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3) }}
      className="relative pl-12"
    >
      {/* Connector */}
      <div
        className={cn(
          'absolute left-[18px] top-9 bottom-0 w-px',
          isFuture ? 'border-l border-dashed border-muted-foreground/40' : 'bg-border'
        )}
      />
      {/* Node icon */}
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        className={cn(
          'absolute left-0 top-0 size-9 rounded-full flex items-center justify-center border-2 transition-all',
          isDone && 'bg-success text-success-foreground border-success',
          isCurrent && 'bg-primary text-primary-foreground border-primary pulse-ring',
          isFuture && 'bg-muted text-muted-foreground border-muted-foreground/30'
        )}
      >
        {m.icon}
      </button>
      {/* Content */}
      <button
        onClick={onToggle}
        className="w-full text-left mb-4 focus:outline-none"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <h4
            className={cn(
              'font-medium',
              isFuture && 'text-muted-foreground'
            )}
          >
            {m.title}
          </h4>
          {m.recurring && (
            <Badge variant="outline" className="text-[10px]">
              Recurring
            </Badge>
          )}
          {isCurrent && (
            <Badge className="bg-primary/15 text-primary text-[10px]">
              In progress
            </Badge>
          )}
          {isDone && (
            <Badge className="bg-success/15 text-success text-[10px]">
              <CheckCircle2 className="size-3" /> Done
            </Badge>
          )}
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground">
          {format(new Date(m.date), 'PPP')} · {formatDistanceToNow(new Date(m.date), { addSuffix: true })}
        </div>
        <p className={cn('mt-1 text-sm', isFuture ? 'text-muted-foreground' : 'text-foreground/80')}>
          {m.description}
        </p>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            transition={{ duration: 0.25 }}
            className="mt-3 space-y-2"
          >
            {(m.attachments?.length ?? 0) > 0 && (
              <div className="rounded-md border bg-muted/30 p-2 space-y-1.5">
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                  Attachments
                </div>
                {m.attachments!.map((a, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <FileIcon className="size-3.5 text-primary" />
                    <span className="font-medium">{a.name}</span>
                    <span className="text-muted-foreground">· {a.size}</span>
                  </div>
                ))}
              </div>
            )}
            {(m.comments?.length ?? 0) > 0 && (
              <div className="rounded-md border bg-muted/30 p-2 space-y-1.5">
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">
                  Comments
                </div>
                {m.comments!.map((c, i) => (
                  <div key={i} className="text-xs">
                    <span className="font-medium text-primary">{c.author}:</span>{' '}
                    <span className="text-foreground/80">{c.body}</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </button>
    </motion.div>
  )
}

/* ---------- Discussion ---------- */
interface Comment {
  id: string
  author: string
  avatar?: string
  body: string
  createdAt: string
  replies?: Comment[]
}
// Project-level discussion threads and file storage are not backed by a
// database table yet — show an honest empty state instead of fake data.
const MOCK_COMMENTS: Comment[] = []

function CommentThread({ c }: { c: Comment }) {
  return (
    <div className="space-y-2">
      <div className="flex gap-3">
        <Avatar className="size-8 shrink-0">
          <AvatarImage src={c.avatar} alt={c.author} />
          <AvatarFallback className="text-[10px]">
            {c.author.split(' ').map((p) => p[0]).slice(0, 2).join('')}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium">{c.author}</span>
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
            </span>
          </div>
          <p className="mt-1 text-sm text-foreground/90">{c.body}</p>
          <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
            <button className="hover:text-primary transition-colors">Reply</button>
            <button className="hover:text-primary transition-colors">Like</button>
          </div>
        </div>
      </div>
      {c.replies && c.replies.length > 0 && (
        <div className="pl-10 space-y-2 border-l ml-4">
          {c.replies.map((r) => (
            <CommentThread key={r.id} c={r} />
          ))}
        </div>
      )}
    </div>
  )
}

// Project file storage is not backed by a database table yet — show an
// honest empty state instead of a fake, always-identical file list.
const MOCK_FILES: { name: string; size: string; modified: string; type: string }[] = []

const FILE_ICON: Record<string, React.ReactNode> = {
  pdf: <FileIcon className="size-4 text-destructive" />,
  xls: <FileIcon className="size-4 text-success" />,
  img: <FileIcon className="size-4 text-primary" />,
  json: <FileIcon className="size-4 text-warning" />,
  doc: <FileIcon className="size-4 text-info" />,
  csv: <FileIcon className="size-4 text-success" />,
  video: <FileIcon className="size-4 text-accent" />,
}

/* ---------- Main view ---------- */
export function ProjectDetailView() {
  const { params, navigate, user } = useAppStore()
  const id = (params.id as string) || 'p-0'
  const canDeleteProject = user?.role === 'ADMIN'
  const { data, loading, error, refetch } = useFetch<{ item: Project; members: Member[] }>(`/api/projects/${id}`, [id])
  // These mirror the server's checks, to hide what would otherwise be refused.
  const isProjectSupervisor = user?.role === 'SUPERVISOR' && data?.item?.supervisorId === user.id
  const canEditProject = user?.role === 'ADMIN' || isProjectSupervisor
  const canSeeScore = user?.role === 'ADMIN' || isProjectSupervisor || !!data?.members?.some((m) => m.id === user?.id)
  const [chosenTab, setTab] = React.useState((params.tab as string) || 'overview')
  const tab = chosenTab === 'score' && !canSeeScore ? 'overview' : chosenTab
  const [teamOpen, setTeamOpen] = React.useState(false)
  const [expandedMilestone, setExpandedMilestone] = React.useState<string | null>(null)
  const [commentInput, setCommentInput] = React.useState('')
  const [editOpen, setEditOpen] = React.useState(false)
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const [archiving, setArchiving] = React.useState(false)

  if (loading) {
    return (
      <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-4">
        <div className="h-6 w-1/3 bg-muted rounded animate-shimmer" />
        <div className="aspect-[16/6] rounded-xl bg-muted animate-shimmer" />
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 bg-muted rounded-xl animate-shimmer" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !data?.item) {
    return (
      <div className="p-6 lg:p-8 max-w-3xl mx-auto">
        <EmptyState
          title="Project not found"
          description="The project you are looking for could not be loaded."
          action={
            <Button onClick={() => navigate('projects')}>
              <ArrowLeft className="size-4" /> Back to projects
            </Button>
          }
        />
      </div>
    )
  }

  const p = data.item
  const members = parseJson<TeamMember[]>(p.teamMembers, [])
  const tags = parseJson<string[]>(p.tags, [])
  const timeline = buildTimeline(p.progress, p.deadline, p.createdAt)
  const daysLeft = differenceInDays(new Date(p.deadline), new Date())
  const isOverdue = daysLeft < 0

  async function handleDelete() {
    setDeleting(true)
    try {
      const res = await fetch(`/api/projects/${p.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed')
      toast.success('Project deleted', { description: p.title })
      setDeleteOpen(false)
      navigate('projects')
    } catch {
      toast.error('Failed to delete project')
    } finally {
      setDeleting(false)
    }
  }

  async function handleArchive() {
    setArchiving(true)
    try {
      const res = await fetch(`/api/projects/${p.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archived: !p.archived }),
      })
      if (!res.ok) throw new Error('Failed')
      toast.success(p.archived ? 'Project unarchived' : 'Project archived', { description: p.title })
      if (!p.archived) navigate('projects')
      else refetch()
    } catch {
      toast.error('Failed to update project')
    } finally {
      setArchiving(false)
    }
  }

  return (
    <div className="pb-10">
      {/* Breadcrumb */}
      <div className="px-4 sm:px-6 lg:px-8 pt-4 max-w-7xl mx-auto">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <button onClick={() => navigate('dashboard')}>Home</button>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <button onClick={() => navigate('projects')}>Projects</button>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="line-clamp-1">{p.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Hero */}
      <div className="px-4 sm:px-6 lg:px-8 mt-4 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative rounded-2xl overflow-hidden border"
        >
          <div className="relative aspect-[16/7]">
            <SmartImage
              src={p.coverImage}
              alt={p.title}
              className="absolute inset-0 size-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/10" />
          </div>
          {/* Hero content */}
          <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
              <div className="space-y-3 max-w-3xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusPill status={p.status} className="backdrop-blur bg-background/90" />
                  {p.featured && (
                    <Badge className="bg-accent text-accent-foreground backdrop-blur">
                      Featured
                    </Badge>
                  )}
                  {tags.slice(0, 3).map((t, i) => (
                    <Badge key={i} variant="outline" className="backdrop-blur bg-background/20 text-white border-white/30">
                      {t}
                    </Badge>
                  ))}
                </div>
                <h1 className="text-2xl sm:text-4xl font-bold text-white drop-shadow">{p.title}</h1>
                <p className="text-white/85 text-sm sm:text-base line-clamp-2">{p.description}</p>
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="flex items-center gap-2 text-white/90">
                    <Avatar className="size-7 border-2 border-white/50">
                      {p.supervisorAvatar && <AvatarImage src={p.supervisorAvatar} alt={p.supervisorName} />}
                      <AvatarFallback className="text-[10px]">
                        {p.supervisorName.split(' ').map((x) => x[0]).slice(0, 2).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium">{p.supervisorName}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-white/90 text-sm">
                    <CalendarClock className="size-4" />
                    <span>
                      {isOverdue
                        ? `Overdue by ${Math.abs(daysLeft)}d`
                        : `${daysLeft}d left`}
                    </span>
                    <span className="text-white/60">· {format(new Date(p.deadline), 'MMM d, yyyy')}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-white/90 text-sm">
                    <Users className="size-4" />
                    <span>{members.length + 1} collaborators</span>
                  </div>
                </div>
              </div>
              {/* Progress ring (large) */}
              <div className="flex items-center gap-3 rounded-xl bg-background/90 backdrop-blur p-3 shadow-lg self-start">
                <ProgressRing value={p.progress} size={64} stroke={6} />
                <div>
                  <div className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                    Overall Progress
                  </div>
                  <div className="text-2xl font-bold">{p.progress}%</div>
                  <div className="text-xs text-muted-foreground">complete</div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Action bar */}
        <div className="mt-4 flex items-center justify-between gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => navigate('projects')}>
            <ArrowLeft className="size-4" /> Back
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => toast.success('Bookmarked', { description: p.title })}>
              <Bookmark className="size-4" /> Bookmark
            </Button>
            <Button variant="outline" size="sm" onClick={() => toast.success('Link copied', { description: 'Share with your team' })}>
              <Share2 className="size-4" /> Share
            </Button>
            {canEditProject && (
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                <Pencil className="size-4" /> Edit
              </Button>
            )}
            {(canEditProject || canDeleteProject) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" className="size-9" aria-label="More actions">
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {canEditProject && (
                    <DropdownMenuItem onClick={handleArchive} disabled={archiving}>
                      {archiving ? 'Working…' : p.archived ? 'Unarchive project' : 'Archive project'}
                    </DropdownMenuItem>
                  )}
                  {canDeleteProject && (
                    <DropdownMenuItem className="text-destructive" onClick={() => setDeleteOpen(true)}>
                      Delete project
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab} className="mt-6">
          <TabsList className="h-9 w-full sm:w-auto overflow-x-auto no-scrollbar">
            <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
            <TabsTrigger value="timeline" className="text-xs">Timeline</TabsTrigger>
            <TabsTrigger value="files" className="text-xs">Files</TabsTrigger>
            <TabsTrigger value="discussion" className="text-xs">Discussion</TabsTrigger>
            {canSeeScore && <TabsTrigger value="score" className="text-xs">Score</TabsTrigger>}
          </TabsList>

          {/* Overview tab */}
          <TabsContent value="overview" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left column */}
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Project Description</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm text-foreground/85">
                    <p>{p.description}</p>
                    <p>
                      This initiative brings together an interdisciplinary team to advance the state of the art and deliver practical, reproducible results. The work is structured around clear milestones, regular reviews, and iterative feedback from both academia and industry partners.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Objectives</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {[
                      'Define the problem space and identify key research questions.',
                      'Design and implement a working prototype within the project timeline.',
                      'Evaluate against established baselines and report findings.',
                      'Document reproducibility and publish an open-source release.',
                    ].map((o, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="size-4 text-success mt-0.5 shrink-0" />
                        <span>{o}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Methodology</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-foreground/85 space-y-2">
                    <p>The project follows an agile research methodology with two-week sprints, weekly supervisor syncs, and a formal midpoint review. Continuous integration and reproducible experiments are first-class citizens — every reported metric is tied to a versioned commit.</p>
                  </CardContent>
                </Card>
                {tags.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Tags</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {tags.map((t, i) => (
                          <Badge key={i} variant="secondary">{t}</Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
              {/* Right sidebar */}
              <div className="space-y-6">
                {/* Supervisor card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Supervisor</CardTitle>
                  </CardHeader>
                  <CardContent className="flex items-center gap-3">
                    <Avatar className="size-12">
                      {p.supervisorAvatar && <AvatarImage src={p.supervisorAvatar} alt={p.supervisorName} />}
                      <AvatarFallback>
                        {p.supervisorName.split(' ').map((x) => x[0]).slice(0, 2).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="font-medium truncate">{p.supervisorName}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Briefcase className="size-3" /> Faculty Supervisor
                      </div>
                    </div>
                  </CardContent>
                </Card>
                {/* Team members */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{p.teamType === 'TEAM' ? 'Team project' : 'Solo project'}</CardTitle>
                    <CardDescription>
                      {members.length === 0 ? 'No students yet' : members.length === 1 ? '1 student' : `${members.length} students`}
                      {p.teamType === 'TEAM' && (p.scoringMode === 'SHARED' ? ', one score for the team' : ', a score for each student')}
                    </CardDescription>
                    {isProjectSupervisor && (
                      <Button variant="outline" size="sm" className="mt-2 w-fit" onClick={() => setTeamOpen(true)}>
                        <Users className="size-4" /> Change team and scoring
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-3 max-h-72 overflow-y-auto scrollbar-thin">
                    {members.map((m, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarImage src={m.avatar} alt={m.name} />
                          <AvatarFallback className="text-[10px]">
                            {m.name.split(' ').map((x) => x[0]).slice(0, 2).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium truncate">{m.name}</div>
                          <div className="text-xs text-muted-foreground">Member</div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
                {/* Key dates */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Key Dates</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Started</span>
                      <span>{p.createdAt ? format(new Date(p.createdAt), 'MMM d, yyyy') : '—'}</span>
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Deadline</span>
                      <span className={isOverdue ? 'text-destructive font-medium' : ''}>
                        {format(new Date(p.deadline), 'MMM d, yyyy')}
                      </span>
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Status</span>
                      <StatusPill status={p.status} />
                    </div>
                  </CardContent>
                </Card>
                {/* Department link */}
                {p.departmentId && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Department</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start"
                        onClick={() => navigate('department-detail', { id: p.departmentId! })}
                      >
                        <Link2 className="size-4" /> View department
                        <ChevronRight className="size-4 ml-auto" />
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Score tab */}
          {canSeeScore && (
            <TabsContent value="score" className="mt-6">
              <ProjectScore
                key={`${p.teamType}:${data.members.map((m) => m.id).join()}`}
                projectId={p.id}
                onEditTeam={() => setTeamOpen(true)}
              />
            </TabsContent>
          )}

          {/* Timeline tab */}
          <TabsContent value="timeline" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Project Timeline</CardTitle>
                <CardDescription>
                  Click any milestone to expand its details. The active step is highlighted with a pulsing ring.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-0 pt-2">
                  {timeline.map((m, i) => (
                    <TimelineNode
                      key={m.id}
                      m={m}
                      index={i}
                      expanded={expandedMilestone === m.id}
                      onToggle={() =>
                        setExpandedMilestone((cur) => (cur === m.id ? null : m.id))
                      }
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Files tab */}
          <TabsContent value="files" className="mt-6">
            <div className="space-y-6">
              {/* Drop zone — file storage for projects is not available yet */}
              <div
                className="rounded-xl border-2 border-dashed p-8 text-center border-muted-foreground/20 bg-muted/20 cursor-not-allowed"
                aria-disabled="true"
              >
                <Upload className="size-10 mx-auto mb-2 text-muted-foreground/50" />
                <h3 className="font-medium text-muted-foreground">File uploads not available yet</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Project file storage is coming in a future update.
                </p>
              </div>
              {/* File list */}
              <Card>
                <CardHeader>
                  <CardTitle>Project Files ({MOCK_FILES.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  {MOCK_FILES.length === 0 ? (
                    <EmptyState
                      icon={<FileIcon className="size-12" />}
                      title="No files yet"
                      description="Files shared for this project will appear here."
                      className="border-0 p-6"
                    />
                  ) : (
                    <div className="max-h-96 overflow-y-auto scrollbar-thin divide-y">
                      {MOCK_FILES.map((f, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors"
                        >
                          <div className="size-9 rounded-md bg-muted flex items-center justify-center shrink-0">
                            {FILE_ICON[f.type] ?? <FileIcon className="size-4" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium truncate">{f.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {f.size} · Modified {formatDistanceToNow(new Date(f.modified), { addSuffix: true })}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            onClick={() => toast.info('Download started', { description: f.name })}
                          >
                            <Download className="size-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Discussion tab */}
          <TabsContent value="discussion" className="mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-5">
                <Card>
                  <CardHeader>
                    <CardTitle>Discussion ({MOCK_COMMENTS.length})</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    {MOCK_COMMENTS.length === 0 ? (
                      <EmptyState
                        icon={<Send className="size-12" />}
                        title="No discussion yet"
                        description="Project discussion threads are coming in a future update."
                        className="border-0 p-6"
                      />
                    ) : (
                      MOCK_COMMENTS.map((c) => (
                        <CommentThread key={c.id} c={c} />
                      ))
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 space-y-3">
                    <div className="text-sm font-medium">Add a comment</div>
                    <Textarea
                      placeholder="Project discussion is not available yet"
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      rows={3}
                      disabled
                    />
                    <div className="flex items-center justify-between">
                      <div className="text-xs text-muted-foreground">
                        Coming in a future update
                      </div>
                      <Button size="sm" disabled>
                        <Send className="size-4" /> Post comment
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Participants</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {members.slice(0, 5).map((m, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Avatar className="size-7">
                          <AvatarImage src={m.avatar} alt={m.name} />
                          <AvatarFallback className="text-[10px]">
                            {m.name.split(' ').map((x) => x[0]).slice(0, 2).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm truncate">{m.name}</span>
                      </div>
                    ))}
                    <Separator />
                    <div className="text-xs text-muted-foreground">
                      <MapPin className="size-3 inline mr-1" />
                      Online · {members.length} watching
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <ProjectFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        mode="edit"
        project={p}
        onSaved={() => refetch()}
      />

      {isProjectSupervisor && teamOpen && (
        <TeamDialog
          projectId={p.id}
          initial={{ teamType: p.teamType, scoringMode: p.scoringMode, members: data.members }}
          open={teamOpen}
          onOpenChange={setTeamOpen}
          onSaved={refetch}
        />
      )}

      <AlertDialog open={deleteOpen} onOpenChange={(v) => !deleting && setDeleteOpen(v)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this project?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{p.title}&rdquo; and cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? 'Deleting…' : 'Delete project'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default ProjectDetailView
