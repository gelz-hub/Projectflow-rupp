'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles, ArrowRight, Newspaper, FolderKanban, BarChart3, CalendarDays,
  Bell, Building2, Check, ChevronRight, Star, Quote, Github, Twitter, Linkedin, Youtube,
  Sun, Moon, Monitor, Zap, Users, FileText, Award, Search, Menu, X,
} from 'lucide-react'
import { useAppStore, type ViewId } from '@/lib/store'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AnimatedCounter, ProgressRing, Sparkline, SmartImage, SectionHeading,
} from '@/components/ui-shared'
import { useFetch } from '@/hooks/use-fetch'
import { Footer } from '@/components/app/footer'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'

const img = (q: string, w = 1200, h = 800) =>
  `https://images.unsplash.com/photo-${q}?auto=format&fit=crop&w=${w}&h=${h}&q=80`

const FEATURES = [
  { icon: Newspaper, title: 'News & Content Hub', desc: 'News, announcements, events, research, scholarships — all in one beautiful, filterable hub.' },
  { icon: FolderKanban, title: 'Project Workspace', desc: 'Rich project cards with progress rings, animated timelines, and Kanban views.' },
  { icon: BarChart3, title: 'Beautiful Analytics', desc: 'GitHub-style contribution heatmaps, submission trends, and interactive charts.' },
  { icon: CalendarDays, title: 'Modern Calendar', desc: 'Month, week, day, and agenda views with conflict detection and .ics export.' },
  { icon: Bell, title: 'Real-time Notifications', desc: 'A polished notification center with priority chips, filters, and live updates.' },
  { icon: Building2, title: 'Faculty Profiles', desc: 'Each RUPP faculty and institute gets a rich profile page with faculty, projects, and news.' },
]

const STATS = [
  { label: 'Active Students', value: 12400, suffix: '+', spark: [40, 55, 48, 62, 70, 68, 82, 90, 95] },
  { label: 'Research Projects', value: 860, suffix: '+', spark: [20, 35, 40, 38, 55, 60, 75, 80, 88] },
  { label: 'Faculties & Institutes', value: 8, suffix: '', spark: [6, 6, 7, 7, 7, 8, 8, 8, 8] },
  { label: 'Publications', value: 1200, suffix: '+', spark: [80, 110, 140, 180, 220, 280, 340, 420, 500] },
]

const FAQS = [
  { q: 'Who can use RUPP ProjectFlow?', a: 'Every student, lecturer, and staff member at the Royal University of Phnom Penh. One account gives you access to news, projects, departments, events, and analytics across all faculties.' },
  { q: 'Which faculties and institutes are included?', a: 'All eight: IT Engineering (ITE), Institute for International Studies and Public Policy (IISPP), Institute of Foreign Languages (IFL), Faculty of Science (FOS), Faculty of Engineering (FOE), Faculty of Development Studies (FDS), Faculty of Education, and Faculty of Social Science and Humanities (FSSH).' },
  { q: 'Does it work with the systems RUPP already uses?', a: 'Yes. RUPP ProjectFlow connects to the university\u2019s existing Moodle and student information systems, so news, projects, and records stay in sync without double entry.' },
  { q: 'How is it rolled out across faculties?', a: 'Faculties are onboarded one at a time, with the campus IT team handling accounts, single sign-on, and short training sessions for staff and students.' },
  { q: 'Is my data safe?', a: 'All data stays within RUPP\u2019s control, with role-based access and encryption in transit and at rest, following the university\u2019s IT and data-protection policies.' },
  { q: 'Is there training for lecturers and students?', a: 'Yes \u2014 live sessions, short video tutorials, an in-product onboarding flow, and a dedicated contact in the campus IT team.' },
  { q: 'How much does it cost to use?', a: 'Nothing. RUPP ProjectFlow is free for all RUPP students, lecturers, and staff \u2014 it is an internal university platform, not a paid subscription.' },
]

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="h-9 w-9" />
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg">
          {theme === 'dark' ? <Moon className="h-4 w-4" /> : theme === 'system' ? <Monitor className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme('light')}><Sun className="h-4 w-4 mr-2" /> Light</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')}><Moon className="h-4 w-4 mr-2" /> Dark</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')}><Monitor className="h-4 w-4 mr-2" /> System</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Nav() {
  const { navigate, setCommandOpen } = useAppStore()
  const [scrolled, setScrolled] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Nav links scroll to the relevant landing section (smooth), or jump to a view
  const navLinks: { label: string; action: () => void }[] = [
    { label: 'Features', action: () => scrollTo('features') },
    { label: 'News', action: () => scrollTo('news') },
    { label: 'Events', action: () => scrollTo('events') },
    { label: 'Faculties', action: () => scrollTo('faculties') },
    { label: 'FAQ', action: () => scrollTo('faq') },
  ]

  const scrollTo = (id: string) => {
    setMobileOpen(false)
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-4 pt-3">
      <div
        className={
          'max-w-7xl mx-auto rounded-2xl transition-all duration-300 ' +
          (scrolled
            ? 'liquid-glass shadow-lg'
            : 'liquid-glass border-transparent')
        }
      >
        <div className="h-14 flex items-center gap-3 px-3 sm:px-4">
          <button onClick={() => navigate('landing')} className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="leading-none">
              <div className="font-bold text-sm tracking-tight">RUPP ProjectFlow</div>
              <div className="text-[9px] text-muted-foreground uppercase tracking-wider">Royal University of Phnom Penh</div>
            </div>
          </button>
          <nav className="hidden md:flex items-center gap-0.5 ml-3">
            {navLinks.map((l) => (
              <button
                key={l.label}
                onClick={l.action}
                className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-lg transition-colors"
              >
                {l.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={() => setCommandOpen(true)}
              className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-lg border border-border bg-background/40 hover:bg-muted text-sm text-muted-foreground transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search…</span>
              <kbd className="text-[10px] font-mono border rounded px-1">⌘K</kbd>
            </button>
            <ThemeToggle />
            <Button size="sm" onClick={() => navigate('dashboard')} className="bg-primary text-primary-foreground h-9">
              Dashboard <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden h-9 w-9"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        {mobileOpen && (
          <div className="md:hidden border-t border-border/40 px-3 py-2 space-y-1">
            {navLinks.map((l) => (
              <button
                key={l.label}
                onClick={l.action}
                className="block w-full text-left px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-foreground/5 rounded-lg transition-colors"
              >
                {l.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  )
}

function Hero() {
  const { navigate } = useAppStore()
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="absolute top-1/4 -left-32 h-72 w-72 rounded-full bg-primary/20 blur-3xl animate-float" />
      <div className="absolute top-1/3 -right-32 h-80 w-80 rounded-full bg-accent/20 blur-3xl animate-float" style={{ animationDelay: '1s' }} />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-20 lg:pt-16 lg:pb-32">
        <div className="max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full liquid-glass px-3 py-1 text-xs font-medium text-muted-foreground mb-6"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            RUPP ProjectFlow · Cambodia's flagship university platform
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.05 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05]"
          >
            Royal University of <br className="hidden sm:block" />
            <span className="text-gradient">Phnom Penh, in one place.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl leading-relaxed"
          >
            The Royal University of Phnom Penh’s project and academic hub. News, research, projects, events, and analytics — beautifully designed, fast, and built for every RUPP student, lecturer, and staff member.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="mt-8 flex flex-col sm:flex-row gap-3"
          >
            <Button size="lg" onClick={() => navigate('dashboard')} className="h-12 px-6 text-base bg-primary text-primary-foreground">
              Explore dashboard <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('news')} className="h-12 px-6 text-base">
              Read the news
            </Button>
          </motion.div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-2"><Check className="h-4 w-4 text-success" /> Free for students</div>
            <div className="flex items-center gap-2"><Check className="h-4 w-4 text-success" /> One RUPP login</div>
            <div className="flex items-center gap-2"><Check className="h-4 w-4 text-success" /> 8 faculties & institutes</div>
          </div>
        </div>

        {/* Image collage with liquid glass overlay card */}
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-16 relative"
        >
          <div className="grid grid-cols-12 gap-3 sm:gap-4 max-w-5xl">
            <div className="col-span-7 row-span-2 rounded-2xl overflow-hidden border border-border shadow-xl">
              <SmartImage src={img('1517694712202-14dd9538aa97', 1200, 700)} alt="RUPP Campus" className="aspect-[16/9]" />
            </div>
            <div className="col-span-5 rounded-2xl overflow-hidden border border-border shadow-lg">
              <SmartImage src={img('1523050854058-8df90110c9f1', 600, 400)} alt="RUPP Library" className="aspect-[3/2]" />
            </div>
            <div className="col-span-5 rounded-2xl overflow-hidden border border-border shadow-lg">
              <SmartImage src={img('1540575467063-178a50c2df87', 600, 400)} alt="RUPP Event" className="aspect-[3/2]" />
            </div>
          </div>
          {/* Floating glass stat card */}
          <motion.div
            initial={{ opacity: 0, y: 20, x: 20 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="hidden md:block absolute -bottom-6 -right-2 lg:right-6 liquid-glass rounded-2xl p-4 w-60"
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="h-8 w-8 rounded-lg glass-orb grid place-items-center">
                <Users className="h-4 w-4 text-primary-foreground" />
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Active RUPP students</div>
                <div className="text-lg font-bold leading-none">12,400+</div>
              </div>
            </div>
            <div className="text-[11px] text-muted-foreground">across 8 faculties & institutes</div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

function TrustedBy() {
  return (
    <section className="py-10 bg-muted/20 border-y border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-5">
          Used across every faculty at RUPP
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 opacity-70">
          {['ITE', 'IISPP', 'IFL', 'FOS', 'FOE', 'FDS', 'Education', 'FSSH'].map((p) => (
            <span key={p} className="text-base sm:text-lg font-bold tracking-tight">{p}</span>
          ))}
        </div>
      </div>
    </section>
  )
}

function Features() {
  return (
    <section id="features" className="py-20 lg:py-28 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeading
          align="center"
          eyebrow="Everything you need"
          title="One platform for the entire campus"
          description="From research projects to campus news, RUPP ProjectFlow brings every academic workflow into a single, beautifully designed workspace."
        />
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
            >
              <div className="liquid-glass liquid-glass-hover rounded-xl p-6 h-full">
                <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary grid place-items-center mb-4">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-lg mb-1.5">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Stats() {
  return (
    <section className="py-16 bg-muted/30 border-y border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="text-center sm:text-left"
            >
              <div className="flex items-end gap-3 justify-center sm:justify-start">
                <AnimatedCounter value={s.value} suffix={s.suffix} className="text-4xl lg:text-5xl font-bold tracking-tight text-foreground" />
                <Sparkline data={s.spark} className="text-primary mb-2" width={64} height={24} />
              </div>
              <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

interface ContentItem {
  id: string; type: string; title: string; excerpt: string; coverImage: string
  authorName: string; authorAvatar: string; readTime: number; createdAt: string
  eventDate: string | null; eventLocation: string | null; category: string
}

function NewsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: ContentItem[] }>('/api/contents?type=NEWS&limit=3')
  const items = data?.items ?? []
  return (
    <section id="news" className="py-20 lg:py-28 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-10">
          <SectionHeading
            eyebrow="Latest news"
            title="What's happening at RUPP"
            description="Stay informed with the latest news, breakthroughs, and stories from across campus."
          />
          <Button variant="ghost" onClick={() => navigate('news')} className="hidden sm:inline-flex shrink-0">
            View all <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {items.map((n, i) => (
            <motion.button
              key={n.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              onClick={() => navigate('news-detail', { id: n.id })}
              className="text-left group"
            >
              <Card className="overflow-hidden h-full hover:shadow-lg hover:-translate-y-1 transition-all duration-300 border-border/60">
                <SmartImage src={n.coverImage} alt={n.title} className="aspect-[16/9]" />
                <CardContent className="p-5">
                  <Badge variant="secondary" className="mb-3 bg-primary/10 text-primary hover:bg-primary/15">{n.category}</Badge>
                  <h3 className="font-semibold text-lg leading-snug mb-2 group-hover:text-primary transition-colors line-clamp-2">{n.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{n.excerpt}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Avatar className="h-6 w-6"><AvatarImage src={n.authorAvatar} /><AvatarFallback>{n.authorName[0]}</AvatarFallback></Avatar>
                    <span className="font-medium text-foreground">{n.authorName}</span>
                    <span>·</span>
                    <span>{format(new Date(n.createdAt), 'MMM d')}</span>
                    <span>·</span>
                    <span>{n.readTime} min</span>
                  </div>
                </CardContent>
              </Card>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

function EventsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: ContentItem[] }>('/api/contents?type=EVENT&limit=4')
  const items = data?.items ?? []
  return (
    <section id="events" className="py-20 lg:py-28 bg-muted/30 border-y border-border scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeading
          align="center"
          eyebrow="Upcoming events"
          title="Mark your calendar"
          description="Talks, workshops, hackathons, and conferences happening soon across RUPP."
        />
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((e, i) => (
            <motion.div
              key={e.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.06 }}
            >
              <Card className="overflow-hidden h-full hover:shadow-lg hover:-translate-y-1 transition-all cursor-pointer border-border/60" onClick={() => navigate('news-detail', { id: e.id })}>
                <div className="relative">
                  <SmartImage src={e.coverImage} alt={e.title} className="aspect-[4/3]" />
                  {e.eventDate && (
                    <div className="absolute top-3 left-3 rounded-lg bg-background/90 backdrop-blur px-2.5 py-1.5 text-center shadow">
                      <div className="text-xs font-semibold uppercase text-primary leading-none">{format(new Date(e.eventDate), 'MMM')}</div>
                      <div className="text-lg font-bold leading-none mt-0.5">{format(new Date(e.eventDate), 'd')}</div>
                    </div>
                  )}
                </div>
                <CardContent className="p-4">
                  <Badge variant="secondary" className="mb-2 bg-accent/15 text-accent-foreground">{e.category}</Badge>
                  <h3 className="font-semibold leading-snug mb-1 line-clamp-2">{e.title}</h3>
                  {e.eventLocation && <p className="text-xs text-muted-foreground">{e.eventLocation}</p>}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

interface ProjectItem {
  id: string; title: string; description: string; coverImage: string
  status: string; progress: number; supervisorName: string
}

function ProjectsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: ProjectItem[] }>('/api/projects?featured=true&limit=3')
  const items = data?.items ?? []
  return (
    <section className="py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeading
          eyebrow="Project showcase"
          title="Research that pushes boundaries"
          description="A glimpse of the groundbreaking work happening across RUPP faculties and institutes."
        />
        <div className="mt-12 grid md:grid-cols-3 gap-6">
          {items.map((p, i) => (
            <motion.button
              key={p.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              onClick={() => navigate('project-detail', { id: p.id })}
              className="text-left group"
            >
              <Card className="overflow-hidden h-full hover:shadow-xl hover:-translate-y-1 transition-all border-border/60">
                <div className="relative">
                  <SmartImage src={p.coverImage} alt={p.title} className="aspect-[16/10]" />
                  <div className="absolute bottom-3 right-3 rounded-full bg-background/90 backdrop-blur p-1 shadow">
                    <ProgressRing value={p.progress} size={48} stroke={4} />
                  </div>
                </div>
                <CardContent className="p-5">
                  <h3 className="font-semibold text-lg leading-snug mb-2 group-hover:text-primary transition-colors line-clamp-2">{p.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{p.description}</p>
                  <div className="text-xs text-muted-foreground">Supervised by <span className="font-medium text-foreground">{p.supervisorName}</span></div>
                </CardContent>
              </Card>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

interface DeptItem { id: string; name: string; coverImage: string; description: string; studentCount: number }

function DepartmentsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: DeptItem[] }>('/api/departments')
  const items = (data?.items ?? []).slice(0, 8)
  return (
    <section id="faculties" className="py-20 lg:py-28 bg-muted/30 border-y border-border scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <SectionHeading
          align="center"
          eyebrow="Faculties & Institutes"
          title="A home for every discipline"
          description="Each RUPP faculty and institute gets a rich profile with faculty, projects, news, and research highlights."
        />
        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map((d, i) => (
            <motion.button
              key={d.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              onClick={() => navigate('department-detail', { id: d.id })}
              className="group text-left"
            >
              <Card className="overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all border-border/60">
                <SmartImage src={d.coverImage} alt={d.name} className="aspect-square" />
                <CardContent className="p-3">
                  <div className="font-semibold text-sm leading-tight line-clamp-2 group-hover:text-primary transition-colors">{d.name}</div>
                  <div className="text-[11px] text-muted-foreground mt-1">{d.studentCount.toLocaleString()} students</div>
                </CardContent>
              </Card>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

function Testimonials() {
  const { data } = useFetch<{ items: { id: string; quote: string; author: string; role: string; avatar: string }[] }>('/api/testimonials')
  const items = data?.items ?? []
  const [idx, setIdx] = React.useState(0)
  React.useEffect(() => {
    if (!items.length) return
    const t = setInterval(() => setIdx((i) => (i + 1) % items.length), 5000)
    return () => clearInterval(t)
  }, [items.length])
  if (!items.length) return null
  const cur = items[idx]
  return (
    <section className="py-20 lg:py-28">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <Quote className="h-12 w-12 mx-auto text-primary/30 mb-6" />
        <motion.blockquote
          key={cur.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-2xl sm:text-3xl font-medium leading-relaxed tracking-tight"
        >
          "{cur.quote}"
        </motion.blockquote>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Avatar className="h-12 w-12"><AvatarImage src={cur.avatar} /><AvatarFallback>{cur.author[0]}</AvatarFallback></Avatar>
          <div className="text-left">
            <div className="font-semibold">{cur.author}</div>
            <div className="text-sm text-muted-foreground">{cur.role}</div>
          </div>
        </div>
        <div className="mt-6 flex justify-center gap-1.5">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={cn('h-1.5 rounded-full transition-all', i === idx ? 'w-6 bg-primary' : 'w-1.5 bg-muted-foreground/30')}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

function FAQ() {
  return (
    <section id="faq" className="py-20 lg:py-28 bg-muted/30 border-y border-border scroll-mt-24">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <SectionHeading
          align="center"
          eyebrow="FAQ"
          title="Frequently asked questions"
          description="Everything you need to know about RUPP ProjectFlow. Can't find an answer? Talk to our team."
        />
        <Accordion type="single" collapsible className="mt-10">
          {FAQS.map((f, i) => (
            <AccordionItem key={i} value={`item-${i}`}>
              <AccordionTrigger className="text-left text-base">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground leading-relaxed">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}

function Partners() {
  return (
    <section className="py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-6">
          RUPP students go on to internships & careers at
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 gap-6 items-center">
          {['Ministry of Education', 'ACLEDDA', 'ABA Bank', 'Smart Axiata', 'UNDP', 'WHO', 'USAID', 'JICA'].map((p) => (
            <div key={p} className="text-center text-xs sm:text-sm font-bold tracking-tight opacity-50 grayscale hover:opacity-100 hover:grayscale-0 transition-all">
              {p}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function FinalCTA() {
  const { navigate } = useAppStore()
  return (
    <section className="py-20 lg:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl liquid-glass-primary p-10 sm:p-16">
          <div className="absolute inset-0 bg-dots opacity-20" />
          <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full glass-orb blur-2xl opacity-60 animate-float" />
          <div className="relative max-w-2xl">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground">
              Ready to bring RUPP together?
            </h2>
            <p className="mt-4 text-base sm:text-lg text-muted-foreground">
              Join thousands of RUPP students, lecturers, and staff already using RUPP ProjectFlow. Free for the entire university community — sign in with your RUPP account.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Button size="lg" onClick={() => navigate('dashboard')} className="h-12 px-6 text-base bg-primary text-primary-foreground">
                Open dashboard <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate('news')} className="h-12 px-6 text-base">
                Browse campus news
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export function LandingView() {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1">
        <Hero />
        <TrustedBy />
        <Features />
        <Stats />
        <NewsSection />
        <EventsSection />
        <ProjectsSection />
        <DepartmentsSection />
        <Testimonials />
        <FAQ />
        <Partners />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  )
}
