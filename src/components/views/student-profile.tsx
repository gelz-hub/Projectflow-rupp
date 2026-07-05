'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft, MapPin, Github, Linkedin, Globe, Mail, MessageSquare, UserPlus,
  MoreHorizontal, Award, FileText, GitBranch, Star, Calendar, CheckCircle2,
  Clock, FolderKanban, Users as UsersIcon, Pencil, X, Check, Loader2,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { ProgressRing, StatusPill, SmartImage } from '@/components/ui-shared'
import { formatDistanceToNow, format } from 'date-fns'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface UserDetail {
  item: {
    id: string; name: string; avatar: string; role: string; title: string
    bio: string; coverImage: string; departmentId: string; location: string
    github: string; linkedin: string; portfolio: string
    skills: string; languages: string
  }
  projects: any[]
}

const parse = <T,>(v: string | null | undefined, fallback: T): T => {
  try { return v ? JSON.parse(v) as T : fallback } catch { return fallback }
}

const BADGES = [
  { icon: Star, title: 'Top Contributor', desc: 'Most active student in 2024', color: 'amber' },
  { icon: Award, title: 'Dean\'s List', desc: 'GPA above 3.85', color: 'emerald' },
  { icon: GitBranch, title: 'Open Source', desc: '10+ merged PRs', color: 'violet' },
  { icon: CheckCircle2, title: 'Hackathon Winner', desc: '1st place — Code for Climate', color: 'rose' },
  { icon: FileText, title: 'Published Author', desc: 'Co-authored 2 papers', color: 'cyan' },
  { icon: Calendar, title: 'Perfect Attendance', desc: 'No missed sessions', color: 'slate' },
]

const CERTIFICATES = [
  { name: 'AWS Certified Developer', issuer: 'Amazon Web Services', date: '2024-08-15' },
  { name: 'TensorFlow Developer Certificate', issuer: 'Google', date: '2024-03-22' },
  { name: 'Meta Frontend Developer', issuer: 'Meta', date: '2023-11-10' },
  { name: 'Deep Learning Specialization', issuer: 'DeepLearning.AI', date: '2023-06-05' },
]

const PUBLICATIONS = [
  { title: 'Efficient Edge Inference via Neural Compression', venue: 'NeurIPS 2024', year: 2024, citations: 28, coauthors: 'S. Chen, M. Lin' },
  { title: 'A Federated Learning Framework for Healthcare', venue: 'ICML Workshop 2024', year: 2024, citations: 14, coauthors: 'S. Chen, J. Okoro' },
  { title: 'Real-time Sign Language Translation with Transformers', venue: 'CVPR 2023', year: 2023, citations: 47, coauthors: 'S. Chen, E. Rodriguez' },
]

function ActivityTab() {
  const { data } = useFetch<{ items: any[] }>('/api/activities?limit=20')
  const items = data?.items ?? []
  const verbColor: Record<string, string> = {
    SUBMITTED: 'text-info', UPLOADED: 'text-info', APPROVED: 'text-success',
    COMMENTED: 'text-muted-foreground', REJECTED: 'text-destructive',
    SCHEDULED: 'text-warning', COMPLETED: 'text-success',
  }
  return (
    <div className="relative pl-6">
      <div className="absolute left-2 top-2 bottom-2 w-px bg-border" />
      <div className="space-y-4">
        {items.map((a, i) => (
          <motion.div
            key={a.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03 }}
            className="relative"
          >
            <div className="absolute -left-[18px] top-3 h-3 w-3 rounded-full bg-primary ring-4 ring-background" />
            <Card>
              <CardContent className="p-3 flex items-center gap-3">
                <Avatar className="h-8 w-8"><AvatarImage src={a.actorAvatar} /><AvatarFallback>{a.actorName[0]}</AvatarFallback></Avatar>
                <div className="flex-1 min-w-0 text-sm">
                  <span className="font-medium">{a.actorName}</span>{' '}
                  <span className={verbColor[a.verb] || 'text-muted-foreground'}>{a.verb.toLowerCase()}</span>{' '}
                  <span className="font-medium">{a.objectName}</span>
                  {a.context && <span className="text-muted-foreground"> · {a.context}</span>}
                </div>
                <div className="text-xs text-muted-foreground whitespace-nowrap">
                  {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export function StudentProfileView() {
  const { params, navigate, user: currentUser, openConversation } = useAppStore()
  const id = (params.id as string) || 'stu-0'
  const { data, loading, refetch } = useFetch<UserDetail>(`/api/users/${id}`)
  const u = data?.item

  // Follow state
  const [isFollowing, setIsFollowing] = React.useState(false)
  const [followerCount, setFollowerCount] = React.useState(0)
  const [followingCount, setFollowingCount] = React.useState(0)
  const [followLoading, setFollowLoading] = React.useState(false)

  // Fetch follow status
  React.useEffect(() => {
    if (!u || !currentUser) return
    fetch(`/api/follow/${u.id}?followerId=${currentUser.id}`)
      .then((r) => r.json())
      .then((d) => {
        setIsFollowing(d.isFollowing)
        setFollowerCount(d.followers)
        setFollowingCount(d.following)
      })
      .catch(() => {})
  }, [u, currentUser])

  const handleFollow = async () => {
    if (!currentUser || !u) return
    setFollowLoading(true)
    try {
      const res = await fetch(`/api/follow/${u.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ followerId: currentUser.id }),
      })
      const d = await res.json()
      setIsFollowing(d.isFollowing)
      setFollowerCount(d.followers)
    } catch {
      // ignore
    }
    setFollowLoading(false)
  }

  const handleUnfollow = async () => {
    if (!currentUser || !u) return
    setFollowLoading(true)
    try {
      const res = await fetch(`/api/follow/${u.id}/unfollow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ followerId: currentUser.id }),
      })
      const d = await res.json()
      setIsFollowing(d.isFollowing)
      setFollowerCount(d.followers)
    } catch {
      // ignore
    }
    setFollowLoading(false)
  }

  const handleMessage = async () => {
    if (!currentUser || !u) return
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'DIRECT',
          participants: [
            { id: currentUser.id, name: currentUser.name, avatar: currentUser.avatar, role: currentUser.role },
            { id: u.id, name: u.name, avatar: u.avatar, role: u.role },
          ],
        }),
      })
      const d = await res.json()
      if (d.item) {
        openConversation(d.item.id)
      }
    } catch {
      // ignore
    }
  }

  // ── Edit Profile ──
  const [editOpen, setEditOpen] = React.useState(false)
  const [editLoading, setEditLoading] = React.useState(false)
  const [editName, setEditName] = React.useState('')
  const [editTitle, setEditTitle] = React.useState('')
  const [editBio, setEditBio] = React.useState('')
  const [editLocation, setEditLocation] = React.useState('')
  const [editGithub, setEditGithub] = React.useState('')
  const [editLinkedin, setEditLinkedin] = React.useState('')
  const [editPortfolio, setEditPortfolio] = React.useState('')
  const [editAvatar, setEditAvatar] = React.useState('')

  // Avatar presets — for users who don't want to use real faces
  const AVATAR_PRESETS = [
    { style: 'avataaars', label: 'Cartoon' },
    { style: 'bottts', label: 'Robot' },
    { style: 'identicon', label: 'Geometric' },
    { style: 'initials', label: 'Initials' },
    { style: 'pixel-art', label: 'Pixel' },
    { style: 'fun-emoji', label: 'Emoji' },
    { style: 'adventurer', label: 'Adventurer' },
    { style: 'shapes', label: 'Shapes' },
  ]

  const openEdit = () => {
    if (!u) return
    setEditName(u.name || '')
    setEditTitle(u.title || '')
    setEditBio(u.bio || '')
    setEditLocation(u.location || '')
    setEditGithub(u.github || '')
    setEditLinkedin(u.linkedin || '')
    setEditPortfolio(u.portfolio || '')
    setEditAvatar(u.avatar || '')
    setEditOpen(true)
  }

  const handleSaveProfile = async () => {
    if (!u || !currentUser) return
    setEditLoading(true)
    try {
      const res = await fetch(`/api/users/${u.id}/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          title: editTitle,
          bio: editBio,
          location: editLocation,
          github: editGithub,
          linkedin: editLinkedin,
          portfolio: editPortfolio,
          avatar: editAvatar,
        }),
      })
      if (!res.ok) throw new Error('Failed')
      const data = await res.json()
      // Update store user if editing own profile
      if (currentUser.id === u.id && data.item) {
        useAppStore.setState({
          user: { ...currentUser, name: data.item.name, avatar: data.item.avatar, title: data.item.title }
        })
      }
      toast.success('Profile updated successfully')
      setEditOpen(false)
      // Refresh only the profile data — no full page reload
      refetch()
    } catch {
      toast.error('Failed to update profile')
    }
    setEditLoading(false)
  }

  const generateAvatar = (style: string) => {
    const seed = editName || u?.name || 'user'
    setEditAvatar(`https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}&radius=50`)
  }
  if (loading || !u) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-40 animate-shimmer rounded-2xl mb-6" />
        <div className="h-32 w-32 rounded-full bg-muted animate-shimmer mx-auto" />
      </div>
    )
  }

  const skills = parse<{ name: string; level: number }[]>(u.skills, [])
  const languages = parse<string[]>(u.languages, [])
  const projects = data?.projects ?? []
  const supervisorName = 'Dr. Sarah Chen'

  return (
    <div>
      {/* Cover + Header */}
      <div className="relative h-56 sm:h-64 overflow-hidden">
        <SmartImage src={u.coverImage} alt={u.name} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-black/30" />
        <div className="absolute top-4 left-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('students')} className="text-white/80 hover:text-white hover:bg-white/10">
            <ArrowLeft className="h-4 w-4 mr-1" /> Directory
          </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Profile header */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-16 sm:-mt-20 relative z-10">
          <Avatar className="h-28 w-28 sm:h-32 sm:w-32 ring-4 ring-background shadow-xl">
            <AvatarImage src={u.avatar} />
            <AvatarFallback className="text-3xl">{u.name[0]}</AvatarFallback>
          </Avatar>
          <div className="flex-1 pb-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{u.name}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-muted-foreground">
              <span>{u.title}</span>
              <span>·</span>
              <span>{u.departmentId}</span>
              {u.location && (<><span>·</span><span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{u.location}</span></>)}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pb-2">
            {currentUser?.id !== u.id && (
              <>
                <Button size="sm" onClick={handleMessage}><MessageSquare className="h-3.5 w-3.5 mr-1" /> Message</Button>
                <Button
                  size="sm"
                  variant={isFollowing ? 'secondary' : 'outline'}
                  onClick={isFollowing ? handleUnfollow : handleFollow}
                  disabled={followLoading}
                >
                  <UserPlus className="h-3.5 w-3.5 mr-1" />
                  {isFollowing ? 'Following' : 'Follow'}
                </Button>
              </>
            )}
            <div className="flex gap-1">
              <Button size="icon" variant="outline" className="h-9 w-9" asChild>
                <a href={u.github} target="_blank" rel="noreferrer"><Github className="h-4 w-4" /></a>
              </Button>
              <Button size="icon" variant="outline" className="h-9 w-9" asChild>
                <a href={u.linkedin} target="_blank" rel="noreferrer"><Linkedin className="h-4 w-4" /></a>
              </Button>
              <Button size="icon" variant="outline" className="h-9 w-9" asChild>
                <a href={u.portfolio} target="_blank" rel="noreferrer"><Globe className="h-4 w-4" /></a>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon" variant="outline" className="h-9 w-9"><MoreHorizontal className="h-4 w-4" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem><Mail className="h-4 w-4 mr-2" /> Email</DropdownMenuItem>
                  <DropdownMenuItem>Report profile</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            {/* Edit Profile button — only visible on own profile */}
            {currentUser?.id === u.id && (
              <Button size="sm" variant="outline" onClick={openEdit}>
                <Pencil className="h-3.5 w-3.5 mr-1" /> Edit Profile
              </Button>
            )}
          </div>
        </div>

        <p className="mt-4 text-muted-foreground max-w-3xl">{u.bio}</p>

        <Separator className="my-6" />

        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="projects">Projects</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="publications">Publications</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview" className="mt-6">
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                {/* Skills */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="font-semibold mb-4 flex items-center gap-2"><Award className="h-4 w-4 text-primary" /> Skills & proficiency</h3>
                    <div className="space-y-4">
                      {skills.map((s) => (
                        <div key={s.name}>
                          <div className="flex justify-between text-sm mb-1.5">
                            <span className="font-medium">{s.name}</span>
                            <span className="text-muted-foreground">{s.level}%</span>
                          </div>
                          <Progress value={s.level} className="h-1.5" />
                        </div>
                      ))}
                    </div>
                    <Separator className="my-5" />
                    <h4 className="text-sm font-semibold mb-3">Programming languages</h4>
                    <div className="flex flex-wrap gap-2">
                      {languages.map((l) => (
                        <Badge key={l} variant="secondary" className="bg-muted">
                          <GitBranch className="h-3 w-3 mr-1" /> {l}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Achievements */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="font-semibold mb-4 flex items-center gap-2"><Star className="h-4 w-4 text-accent" /> Achievements & badges</h3>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {BADGES.map((b) => (
                        <div key={b.title} className="flex items-start gap-3 p-3 rounded-lg border border-border/60 hover:bg-muted/40 transition-colors">
                          <div className={`h-9 w-9 rounded-lg grid place-items-center bg-${b.color}-500/15 text-${b.color}-500 shrink-0`}>
                            <b.icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium">{b.title}</div>
                            <div className="text-xs text-muted-foreground">{b.desc}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Certificates */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="font-semibold mb-4 flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> Certificates</h3>
                    <div className="space-y-3">
                      {CERTIFICATES.map((c) => (
                        <div key={c.name} className="flex items-center gap-3 p-3 rounded-lg border border-border/60">
                          <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary/15 to-accent/15 grid place-items-center text-primary">
                            <Award className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm">{c.name}</div>
                            <div className="text-xs text-muted-foreground">{c.issuer}</div>
                          </div>
                          <div className="text-xs text-muted-foreground">{format(new Date(c.date), 'MMM yyyy')}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right sidebar */}
              <div className="space-y-6">
                {/* Supervisor */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="font-semibold mb-4 flex items-center gap-2"><UsersIcon className="h-4 w-4 text-primary" /> Supervisor</h3>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12"><AvatarImage src="https://api.dicebear.com/9.x/avataaars/svg?seed=Dr.%20Sarah%20Chen&radius=50" /><AvatarFallback>SC</AvatarFallback></Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm">{supervisorName}</div>
                        <div className="text-xs text-muted-foreground">Associate Professor</div>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => navigate('student-profile', { id: 'fac-0' })}>View</Button>
                    </div>
                    <Separator className="my-4" />
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Team members</h4>
                    <div className="flex -space-x-2">
                      {['Priya Sharma', 'Diego Ramirez', 'Mei Lin', 'Omar Khalil'].map((n) => (
                        <Avatar key={n} className="h-8 w-8 ring-2 ring-card"><AvatarImage src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(n)}&radius=50`} /><AvatarFallback>{n[0]}</AvatarFallback></Avatar>
                      ))}
                      <div className="h-8 w-8 rounded-full bg-muted ring-2 ring-card grid place-items-center text-xs font-medium">+3</div>
                    </div>
                  </CardContent>
                </Card>

                {/* Project progress rings */}
                <Card>
                  <CardContent className="p-6">
                    <h3 className="font-semibold mb-4 flex items-center gap-2"><FolderKanban className="h-4 w-4 text-primary" /> Project progress</h3>
                    <div className="grid grid-cols-3 gap-3">
                      {projects.slice(0, 3).map((p) => (
                        <button key={p.id} onClick={() => navigate('project-detail', { id: p.id })} className="text-center hover:bg-muted/40 rounded-lg p-2 transition-colors">
                          <ProgressRing value={p.progress} size={56} stroke={5} />
                          <div className="text-[10px] text-muted-foreground mt-1 line-clamp-1">{p.title}</div>
                        </button>
                      ))}
                      {projects.length === 0 && Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="text-center">
                          <ProgressRing value={[60, 80, 45][i]} size={56} stroke={5} />
                          <div className="text-[10px] text-muted-foreground mt-1">Project {i + 1}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Projects */}
          <TabsContent value="projects" className="mt-6">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {(projects.length ? projects : Array.from({ length: 6 }).map((_, i) => ({
                id: `p-${i}`, title: ['Neural Compression', 'Smart Greenhouse', 'Sign Language Translator', 'Drone Swarm', 'Blockchain Credentials', 'ECG Monitor'][i],
                coverImage: `https://images.unsplash.com/photo-${['1518770660439-4636190af475', '1518709268805-4e9042af2176', '1531297484001-80022131f5a1'][i % 3]}?auto=format&fit=crop&w=800&h=500&q=80`,
                status: ['IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED', 'IN_PROGRESS', 'OVERDUE', 'COMPLETED'][i],
                progress: [25, 45, 60, 78, 90, 100][i],
              }))).map((p, i) => (
                <motion.button
                  key={p.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => navigate('project-detail', { id: p.id })}
                  className="text-left group"
                >
                  <Card className="overflow-hidden h-full hover:shadow-lg hover:-translate-y-1 transition-all">
                    <div className="relative">
                      <SmartImage src={p.coverImage} alt={p.title} className="aspect-[16/10]" />
                      <div className="absolute bottom-2 right-2 rounded-full bg-background/90 p-1"><ProgressRing value={p.progress} size={40} stroke={3} /></div>
                    </div>
                    <CardContent className="p-4">
                      <div className="mb-2"><StatusPill status={p.status} /></div>
                      <h3 className="font-semibold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-2">{p.title}</h3>
                    </CardContent>
                  </Card>
                </motion.button>
              ))}
            </div>
          </TabsContent>

          {/* Activity */}
          <TabsContent value="activity" className="mt-6">
            <ActivityTab />
          </TabsContent>

          {/* Publications */}
          <TabsContent value="publications" className="mt-6">
            <div className="space-y-3 max-w-3xl">
              {PUBLICATIONS.map((p, i) => (
                <motion.div
                  key={p.title}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card>
                    <CardContent className="p-5 flex items-start gap-4">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold leading-snug">{p.title}</h3>
                        <div className="text-sm text-muted-foreground mt-1">{p.venue}</div>
                        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
                          <span>{p.coauthors}</span>
                          <span>·</span>
                          <span>{p.year}</span>
                          <span>·</span>
                          <span className="flex items-center gap-1"><Star className="h-3 w-3 text-accent" /> {p.citations} citations</span>
                        </div>
                      </div>
                      <Button size="sm" variant="outline">View</Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
      <div className="h-12" />

      {/* Edit Profile Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Avatar section */}
            <div>
              <Label>Avatar</Label>
              <div className="flex items-center gap-3 mt-2">
                <Avatar className="h-16 w-16 shrink-0">
                  {editAvatar && <AvatarImage src={editAvatar} />}
                  <AvatarFallback>{editName?.[0] || '?'}</AvatarFallback>
                </Avatar>
                <Input
                  placeholder="Paste image URL or pick a preset below"
                  value={editAvatar}
                  onChange={(e) => setEditAvatar(e.target.value)}
                  className="flex-1"
                />
              </div>
              {/* Avatar presets */}
              <div className="mt-3">
                <div className="text-xs text-muted-foreground mb-2">Don't want to use your real face? Pick an avatar style:</div>
                <div className="grid grid-cols-4 gap-2">
                  {AVATAR_PRESETS.map((preset) => (
                    <button
                      key={preset.style}
                      onClick={() => generateAvatar(preset.style)}
                      className={cn(
                        'flex flex-col items-center gap-1 p-2 rounded-lg border transition-colors',
                        editAvatar.includes(preset.style)
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/40 hover:bg-muted/40'
                      )}
                    >
                      <img
                        src={`https://api.dicebear.com/9.x/${preset.style}/svg?seed=${encodeURIComponent(editName || u?.name || 'user')}&radius=50`}
                        alt={preset.label}
                        className="h-10 w-10 rounded-full"
                      />
                      <span className="text-[10px] font-medium">{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Name */}
            <div>
              <Label htmlFor="edit-name">Name</Label>
              <Input id="edit-name" value={editName} onChange={(e) => setEditName(e.target.value)} className="mt-1.5" placeholder="Your full name" />
            </div>

            {/* Title */}
            <div>
              <Label htmlFor="edit-title">Title / Role</Label>
              <Input id="edit-title" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="mt-1.5" placeholder="e.g. Senior, Associate Professor" />
            </div>

            {/* Bio */}
            <div>
              <Label htmlFor="edit-bio">Bio</Label>
              <Textarea id="edit-bio" value={editBio} onChange={(e) => setEditBio(e.target.value)} className="mt-1.5" rows={3} placeholder="Tell others about yourself..." />
            </div>

            {/* Location */}
            <div>
              <Label htmlFor="edit-location">Location</Label>
              <Input id="edit-location" value={editLocation} onChange={(e) => setEditLocation(e.target.value)} className="mt-1.5" placeholder="e.g. Phnom Penh, Cambodia" />
            </div>

            {/* Social links */}
            <div className="space-y-3">
              <div>
                <Label htmlFor="edit-github">GitHub URL</Label>
                <Input id="edit-github" value={editGithub} onChange={(e) => setEditGithub(e.target.value)} className="mt-1.5" placeholder="https://github.com/username" />
              </div>
              <div>
                <Label htmlFor="edit-linkedin">LinkedIn URL</Label>
                <Input id="edit-linkedin" value={editLinkedin} onChange={(e) => setEditLinkedin(e.target.value)} className="mt-1.5" placeholder="https://linkedin.com/in/username" />
              </div>
              <div>
                <Label htmlFor="edit-portfolio">Portfolio URL</Label>
                <Input id="edit-portfolio" value={editPortfolio} onChange={(e) => setEditPortfolio(e.target.value)} className="mt-1.5" placeholder="https://your-portfolio.com" />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 mt-2">
            <Button onClick={handleSaveProfile} className="flex-1 bg-primary text-primary-foreground" disabled={editLoading}>
              {editLoading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving...</> : <><Check className="h-4 w-4 mr-2" /> Save Changes</>}
            </Button>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              <X className="h-4 w-4 mr-1" /> Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
