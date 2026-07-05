'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles, ArrowRight, Newspaper, FolderKanban, BarChart3, CalendarDays,
  Bell, Building2, Check, ChevronRight, Quote, LayoutDashboard, Users,
  FileText, TrendingUp, Circle,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { AnimatedCounter, SmartImage } from '@/components/ui-shared'
import { useFetch } from '@/hooks/use-fetch'
import { MarketingShell } from '@/components/app/marketing-shell'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'

const img = (q: string, w = 1200, h = 800) =>
  `https://images.unsplash.com/photo-${q}?auto=format&fit=crop&w=${w}&h=${h}&q=80`

const FEATURES = [
  { icon: Newspaper, title: 'News & Content Hub', desc: 'Nine content types — news, announcements, events, research, scholarships — in a filterable masonry layout.' },
  { icon: FolderKanban, title: 'Project Workspace', desc: 'Rich project cards with progress rings, animated timelines, Kanban views, and a supervisor review queue.' },
  { icon: BarChart3, title: 'Analytics Dashboard', desc: 'GitHub-style contribution heatmaps, submission trends, and interactive charts that adapt to dark mode.' },
  { icon: CalendarDays, title: 'Personal + Global Calendar', desc: 'Personal events plus admin-published university events in month, week, day, and agenda views.' },
  { icon: Bell, title: 'Real-time Notifications', desc: 'A notification center with priority chips, filters, live polling, and per-notification actions.' },
  { icon: Building2, title: 'Faculty Profiles', desc: 'Each RUPP faculty gets a rich profile with faculty members, projects, and latest news.' },
]

const STATS = [
  { label: 'Active Students', value: 12400, suffix: '+', trend: '+8%', desc: 'Across 8 faculties', spark: [40, 55, 48, 62, 70, 68, 82, 90, 95] },
  { label: 'Research Projects', value: 860, suffix: '+', trend: '+12%', desc: 'Currently tracked', spark: [20, 35, 40, 38, 55, 60, 75, 80, 88] },
  { label: 'Faculties', value: 8, suffix: '', trend: 'All onboard', desc: 'ITE, IISPP, IFL, FOS, FOE, FDS, Ed, FSSH', spark: [6, 6, 7, 7, 7, 8, 8, 8, 8] },
  { label: 'Publications', value: 1200, suffix: '+', trend: '+15%', desc: 'Research papers indexed', spark: [80, 110, 140, 180, 220, 280, 340, 420, 500] },
]

const FAQS = [
  { q: 'Who can use ProjectFlow?', a: 'Every student, lecturer, and staff member at RUPP. One account gives access to news, projects, departments, events, and analytics.' },
  { q: 'Which faculties are included?', a: 'All eight: ITE, IISPP, IFL, FOS, FOE, FDS, Faculty of Education, and FSSH.' },
  { q: 'Does it support Khmer language?', a: 'The interface is in English. Content can be posted in both Khmer and English, and the platform handles Khmer Unicode throughout.' },
  { q: 'Is my data safe?', a: 'All data stays within the university\u2019s control, with role-based access and encryption in transit and at rest.' },
  { q: 'How much does it cost?', a: 'Nothing. ProjectFlow is free for all RUPP students, lecturers, and staff.' },
  { q: 'Is there training?', a: 'Yes — live sessions, video tutorials, an in-product onboarding flow, and a dedicated IT contact.' },
]

function Sparkline({ data, color = '#10B981' }: { data: number[]; color?: string }) {
  const w = 72, h = 24
  const max = Math.max(...data), min = Math.min(...data)
  const range = max - min || 1
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(' ')
  return <svg width={w} height={h} className="opacity-50"><polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" /></svg>
}

/* ── Dashboard Preview Mockup ── */
function DashboardMockup() {
  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', active: true },
    { icon: FolderKanban, label: 'Projects', active: false },
    { icon: Newspaper, label: 'News', active: false },
    { icon: CalendarDays, label: 'Calendar', active: false },
    { icon: BarChart3, label: 'Analytics', active: false },
  ]
  return (
    <div className="saas-mockup">
      {/* Title bar */}
      <div className="saas-mockup-bar">
        <div className="saas-mockup-dot" style={{ background: '#EF4444' }} />
        <div className="saas-mockup-dot" style={{ background: '#F59E0B' }} />
        <div className="saas-mockup-dot" style={{ background: '#22C55E' }} />
        <div className="ml-3 text-[11px] saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}>ProjectFlow — Dashboard</div>
      </div>
      {/* Body */}
      <div className="flex" style={{ minHeight: 280 }}>
        {/* Sidebar */}
        <div className="saas-mockup-sidebar hidden sm:block" style={{ width: 160 }}>
          <div className="flex items-center gap-2 px-2 mb-3">
            <div className="h-5 w-5 rounded bg-gradient-to-br from-[#10B981] to-[#F59E0B]" />
            <span className="text-[11px] font-bold saas-text" style={{ fontFamily: 'var(--font-inter)' }}>ProjectFlow</span>
          </div>
          {navItems.map((n) => (
            <div key={n.label} className={cn('saas-mockup-nav-item', n.active && 'active')} style={{ fontFamily: 'var(--font-inter)' }}>
              <n.icon className="h-3 w-3" />
              <span>{n.label}</span>
            </div>
          ))}
        </div>
        {/* Main content */}
        <div className="flex-1 p-4 space-y-3">
          {/* Stat row */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Projects', value: '12', icon: FolderKanban },
              { label: 'Reviews', value: '8', icon: FileText },
              { label: 'Hours', value: '38', icon: TrendingUp },
            ].map((s) => (
              <div key={s.label} className="saas-mockup-stat">
                <div className="flex items-center gap-1.5 mb-1">
                  <s.icon className="h-3 w-3 saas-text-emerald" />
                  <span className="text-[9px] saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}>{s.label}</span>
                </div>
                <div className="text-lg font-bold saas-text" style={{ fontFamily: 'var(--font-inter)' }}>{s.value}</div>
              </div>
            ))}
          </div>
          {/* Chart */}
          <div className="saas-mockup-stat">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-medium saas-text" style={{ fontFamily: 'var(--font-inter)' }}>Weekly Activity</span>
              <span className="text-[9px] saas-text-emerald" style={{ fontFamily: 'var(--font-inter)' }}>+12%</span>
            </div>
            <div className="saas-mockup-bar-chart">
              {[30, 45, 35, 60, 50, 75, 40, 65, 55, 80, 70, 90].map((h, i) => (
                <div key={i} className={cn('saas-mockup-bar-item', h > 60 && 'tall')} style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
          {/* Project row */}
          <div className="saas-mockup-stat">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-medium saas-text" style={{ fontFamily: 'var(--font-inter)' }}>Active Projects</span>
              <Circle className="h-2 w-2 fill-[#22C55E] text-[#22C55E]" />
            </div>
            <div className="space-y-1.5">
              {['Neural Compression', 'Khmer NLP', 'Smart Greenhouse'].map((p, i) => (
                <div key={p} className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 rounded-full bg-[var(--saas-border)] overflow-hidden">
                    <div className="h-full bg-[#10B981] rounded-full" style={{ width: `${[75, 45, 90][i]}%` }} />
                  </div>
                  <span className="text-[9px] saas-text-2 w-20 truncate" style={{ fontFamily: 'var(--font-inter)' }}>{p}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Hero ── */
function Hero() {
  const { navigate } = useAppStore()
  return (
    <section className="saas-section pt-12 pb-16 lg:pt-20 lg:pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <span className="saas-badge">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
            Royal University of Phnom Penh
          </span>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}
          className="saas-display mt-6" style={{ fontFamily: 'var(--font-inter)' }}
        >
          Manage Final Year Projects
          <br />
          <span className="saas-text-emerald">beautifully.</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.12 }}
          className="saas-body mx-auto mt-6 max-w-xl" style={{ fontFamily: 'var(--font-inter)' }}
        >
          One platform for every RUPP faculty. Project proposals, weekly reports, real-time messaging, calendar, analytics — designed for students, supervisors, and administrators.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-8 flex flex-col sm:flex-row gap-3 justify-center"
        >
          <button onClick={() => navigate('dashboard')} className="btn-saas-primary flex items-center gap-2" style={{ fontFamily: 'var(--font-inter)' }}>
            Open Dashboard <ArrowRight className="h-4 w-4 btn-arrow" />
          </button>
          <button onClick={() => navigate('news')} className="btn-saas-secondary" style={{ fontFamily: 'var(--font-inter)' }}>
            Read Campus News
          </button>
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}
        >
          <div className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#22C55E]" /> Free for students</div>
          <div className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#22C55E]" /> One RUPP login</div>
          <div className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#22C55E]" /> 8 faculties</div>
        </motion.div>
      </div>

      {/* Dashboard mockup */}
      <motion.div
        initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.35 }}
        className="max-w-4xl mx-auto px-4 sm:px-6 mt-14"
      >
        <DashboardMockup />
      </motion.div>
    </section>
  )
}

/* ── Trusted by ── */
function TrustedBy() {
  return (
    <section className="py-8 border-y border-[var(--saas-border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center text-xs font-semibold uppercase tracking-wider saas-text-2 mb-4" style={{ fontFamily: 'var(--font-inter)' }}>
          Used across every faculty at RUPP
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          {['ITE', 'IISPP', 'IFL', 'FOS', 'FOE', 'FDS', 'Education', 'FSSH'].map((p) => (
            <span key={p} className="text-base sm:text-lg font-bold tracking-tight saas-text-2 opacity-50 hover:opacity-100 transition-opacity" style={{ fontFamily: 'var(--font-inter)' }}>{p}</span>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── Features ── */
function Features() {
  return (
    <section className="saas-section">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4 }} className="text-center mb-12">
          <div className="saas-eyebrow mb-3" style={{ fontFamily: 'var(--font-inter)' }}>Everything you need</div>
          <h2 className="saas-heading" style={{ fontFamily: 'var(--font-inter)' }}>One platform for the entire campus</h2>
          <p className="saas-body mx-auto mt-4 max-w-lg" style={{ fontFamily: 'var(--font-inter)' }}>
            From research projects to campus news, ProjectFlow brings every academic workflow into a single, well-designed workspace.
          </p>
        </motion.div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: i * 0.05 }}>
              <div className="saas-card p-6 h-full">
                <div className="saas-icon h-11 w-11 rounded-xl grid place-items-center mb-4" style={{ background: 'color-mix(in srgb, var(--saas-emerald) 10%, transparent)' }}>
                  <f.icon className="h-5 w-5 saas-text-emerald" />
                </div>
                <h3 className="font-semibold text-lg mb-1.5 saas-text" style={{ fontFamily: 'var(--font-inter)' }}>{f.title}</h3>
                <p className="text-sm saas-text-2 leading-relaxed" style={{ fontFamily: 'var(--font-inter)' }}>{f.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── Stats ── */
function Stats() {
  return (
    <section className="saas-section border-y border-[var(--saas-border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {STATS.map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: i * 0.06 }}>
              <div className="saas-stat">
                <div className="flex items-end justify-between mb-1">
                  <AnimatedCounter value={s.value} suffix={s.suffix} className="text-3xl lg:text-4xl font-bold tracking-tight saas-text" />
                  <Sparkline data={s.spark} />
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-medium text-[#22C55E]">{s.trend}</span>
                  <span className="text-xs saas-text-2">{s.label}</span>
                </div>
                <div className="text-[11px] saas-text-2 opacity-70 mt-0.5">{s.desc}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── News ── */
interface ContentItem { id: string; title: string; excerpt: string; coverImage: string; authorName: string; authorAvatar: string; readTime: number; createdAt: string; category: string }

function NewsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: ContentItem[] }>('/api/contents?type=NEWS&limit=3')
  const items = data?.items ?? []
  return (
    <section className="saas-section">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-10">
          <div>
            <div className="saas-eyebrow mb-2" style={{ fontFamily: 'var(--font-inter)' }}>Latest news</div>
            <h2 className="saas-heading" style={{ fontFamily: 'var(--font-inter)' }}>What's happening at RUPP</h2>
          </div>
          <button onClick={() => navigate('news')} className="hidden sm:flex items-center gap-1 text-sm saas-text-emerald hover:gap-2 transition-all" style={{ fontFamily: 'var(--font-inter)' }}>
            View all <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {items.map((n, i) => (
            <motion.button key={n.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: i * 0.06 }} onClick={() => navigate('news-detail', { id: n.id })} className="text-left group">
              <div className="saas-card overflow-hidden h-full">
                <SmartImage src={n.coverImage} alt={n.title} className="aspect-[16/9]" />
                <div className="p-5">
                  <span className="inline-block text-[11px] font-medium saas-text-emerald px-2 py-0.5 rounded-full mb-3" style={{ background: 'color-mix(in srgb, var(--saas-emerald) 10%, transparent)', fontFamily: 'var(--font-inter)' }}>{n.category}</span>
                  <h3 className="font-semibold text-base leading-snug mb-2 saas-text group-hover:saas-text-emerald transition-colors line-clamp-2" style={{ fontFamily: 'var(--font-inter)' }}>{n.title}</h3>
                  <p className="text-sm saas-text-2 line-clamp-2 mb-3" style={{ fontFamily: 'var(--font-inter)' }}>{n.excerpt}</p>
                  <div className="flex items-center gap-2 text-xs saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}>
                    <Avatar className="h-5 w-5"><AvatarImage src={n.authorAvatar} /><AvatarFallback>{n.authorName[0]}</AvatarFallback></Avatar>
                    <span className="font-medium saas-text">{n.authorName}</span><span>·</span>
                    <span>{format(new Date(n.createdAt), 'MMM d')}</span><span>·</span><span>{n.readTime} min</span>
                  </div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── Events ── */
function EventsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: ContentItem[] }>('/api/contents?type=EVENT&limit=4')
  const items = data?.items ?? []
  return (
    <section className="saas-section border-y border-[var(--saas-border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <div className="saas-eyebrow mb-2" style={{ fontFamily: 'var(--font-inter)' }}>Upcoming events</div>
          <h2 className="saas-heading" style={{ fontFamily: 'var(--font-inter)' }}>Mark your calendar</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((e, i) => (
            <motion.button key={e.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: i * 0.06 }} onClick={() => navigate('news-detail', { id: e.id })} className="text-left group">
              <div className="saas-card overflow-hidden h-full">
                <div className="relative">
                  <SmartImage src={e.coverImage} alt={e.title} className="aspect-[4/3]" />
                  {e.eventDate && (
                    <div className="absolute top-3 left-3 rounded-lg bg-[var(--saas-surface)] border border-[var(--saas-border)] px-2.5 py-1.5 text-center shadow-sm">
                      <div className="text-xs font-semibold uppercase text-[#F59E0B] leading-none">{format(new Date(e.eventDate), 'MMM')}</div>
                      <div className="text-lg font-bold saas-text leading-none mt-0.5">{format(new Date(e.eventDate), 'd')}</div>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <span className="inline-block text-[11px] font-medium text-[#F59E0B] px-2 py-0.5 rounded-full mb-2" style={{ background: 'color-mix(in srgb, #F59E0B 10%, transparent)', fontFamily: 'var(--font-inter)' }}>{e.category}</span>
                  <h3 className="font-semibold text-sm leading-snug line-clamp-2 saas-text" style={{ fontFamily: 'var(--font-inter)' }}>{e.title}</h3>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── Projects ── */
interface ProjectItem { id: string; title: string; description: string; coverImage: string; progress: number; supervisorName: string }
function ProjectsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: ProjectItem[] }>('/api/projects?featured=true&limit=3')
  const items = data?.items ?? []
  return (
    <section className="saas-section">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <div className="saas-eyebrow mb-2" style={{ fontFamily: 'var(--font-inter)' }}>Project showcase</div>
          <h2 className="saas-heading" style={{ fontFamily: 'var(--font-inter)' }}>Research that pushes boundaries</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {items.map((p, i) => (
            <motion.button key={p.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: i * 0.08 }} onClick={() => navigate('project-detail', { id: p.id })} className="text-left group">
              <div className="saas-card overflow-hidden h-full">
                <div className="relative">
                  <SmartImage src={p.coverImage} alt={p.title} className="aspect-[16/10]" />
                  <div className="absolute bottom-3 right-3 rounded-full bg-[var(--saas-surface)] border border-[var(--saas-border)] p-1 shadow-sm">
                    <div className="relative h-12 w-12 grid place-items-center">
                      <svg width="48" height="48" className="-rotate-90">
                        <circle cx="24" cy="24" r="20" fill="none" stroke="var(--saas-border)" strokeWidth="3" />
                        <circle cx="24" cy="24" r="20" fill="none" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeDasharray={2 * Math.PI * 20} strokeDashoffset={2 * Math.PI * 20 * (1 - p.progress / 100)} style={{ transition: 'stroke-dashoffset 0.7s ease' }} />
                      </svg>
                      <span className="absolute text-xs font-bold saas-text">{p.progress}%</span>
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="font-semibold text-base leading-snug mb-2 saas-text group-hover:saas-text-emerald transition-colors line-clamp-2" style={{ fontFamily: 'var(--font-inter)' }}>{p.title}</h3>
                  <p className="text-sm saas-text-2 line-clamp-2 mb-3" style={{ fontFamily: 'var(--font-inter)' }}>{p.description}</p>
                  <div className="text-xs saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}>Supervised by <span className="font-medium saas-text">{p.supervisorName}</span></div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── Departments ── */
interface DeptItem { id: string; name: string; coverImage: string; studentCount: number }
function DepartmentsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: DeptItem[] }>('/api/departments')
  const items = (data?.items ?? []).slice(0, 8)
  return (
    <section className="saas-section border-y border-[var(--saas-border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <div className="saas-eyebrow mb-2" style={{ fontFamily: 'var(--font-inter)' }}>Faculties & Institutes</div>
          <h2 className="saas-heading" style={{ fontFamily: 'var(--font-inter)' }}>A home for every discipline</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map((d, i) => (
            <motion.button key={d.id} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.3, delay: i * 0.05 }} onClick={() => navigate('department-detail', { id: d.id })} className="text-left group">
              <div className="saas-card overflow-hidden">
                <SmartImage src={d.coverImage} alt={d.name} className="aspect-square" />
                <div className="p-3">
                  <div className="font-semibold text-sm leading-tight line-clamp-2 saas-text group-hover:saas-text-emerald transition-colors" style={{ fontFamily: 'var(--font-inter)' }}>{d.name}</div>
                  <div className="text-[11px] saas-text-2 mt-1" style={{ fontFamily: 'var(--font-inter)' }}>{d.studentCount.toLocaleString()} students</div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── Testimonials ── */
function Testimonials() {
  const { data } = useFetch<{ items: { id: string; quote: string; author: string; role: string; avatar: string }[] }>('/api/testimonials')
  const items = data?.items ?? []
  const [idx, setIdx] = React.useState(0)
  React.useEffect(() => { if (!items.length) return; const t = setInterval(() => setIdx((i) => (i + 1) % items.length), 5000); return () => clearInterval(t) }, [items.length])
  if (!items.length) return null
  const cur = items[idx]
  return (
    <section className="saas-section">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <Quote className="h-10 w-10 mx-auto saas-text-emerald opacity-30 mb-6" />
        <motion.blockquote key={cur.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="text-xl sm:text-2xl font-medium leading-relaxed tracking-tight saas-text" style={{ fontFamily: 'var(--font-inter)' }}>
          &ldquo;{cur.quote}&rdquo;
        </motion.blockquote>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Avatar className="h-11 w-11"><AvatarImage src={cur.avatar} /><AvatarFallback>{cur.author[0]}</AvatarFallback></Avatar>
          <div className="text-left">
            <div className="font-semibold saas-text" style={{ fontFamily: 'var(--font-inter)' }}>{cur.author}</div>
            <div className="text-sm saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}>{cur.role}</div>
          </div>
        </div>
        <div className="mt-6 flex justify-center gap-1.5">
          {items.map((_, i) => (
            <button key={i} onClick={() => setIdx(i)} className={cn('h-1.5 rounded-full transition-all', i === idx ? 'w-6 bg-[#10B981]' : 'w-1.5 bg-[var(--saas-border)]')} />
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── FAQ ── */
function FAQ() {
  return (
    <section className="saas-section border-t border-[var(--saas-border)]">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <div className="saas-eyebrow mb-2" style={{ fontFamily: 'var(--font-inter)' }}>FAQ</div>
          <h2 className="saas-heading" style={{ fontFamily: 'var(--font-inter)' }}>Frequently asked questions</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((f, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.3, delay: i * 0.04 }}>
              <div className="saas-card p-5">
                <details className="group">
                  <summary className="font-medium saas-text cursor-pointer flex items-center justify-between list-none" style={{ fontFamily: 'var(--font-inter)' }}>
                    {f.q}
                    <ChevronRight className="h-4 w-4 saas-text-2 group-open:rotate-90 transition-transform shrink-0 ml-2" />
                  </summary>
                  <p className="mt-3 text-sm saas-text-2 leading-relaxed" style={{ fontFamily: 'var(--font-inter)' }}>{f.a}</p>
                </details>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── Partners ── */
function Partners() {
  return (
    <section className="py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center text-xs font-semibold uppercase tracking-wider saas-text-2 mb-4" style={{ fontFamily: 'var(--font-inter)' }}>
          RUPP students go on to internships &amp; careers at
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6">
          {['Ministry of Education', 'ACLEDDA', 'ABA Bank', 'Smart Axiata', 'UNDP', 'WHO', 'USAID', 'JICA'].map((p) => (
            <div key={p} className="text-xs sm:text-sm font-bold tracking-tight saas-text-2 opacity-40 hover:opacity-70 transition-opacity" style={{ fontFamily: 'var(--font-inter)' }}>{p}</div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── CTA ── */
function FinalCTA() {
  const { navigate } = useAppStore()
  return (
    <section className="saas-section">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="saas-cta p-10 sm:p-16 text-center">
          <h2 className="saas-heading relative z-10" style={{ fontFamily: 'var(--font-inter)' }}>Ready to bring RUPP together?</h2>
          <p className="saas-body mx-auto mt-4 relative z-10 max-w-lg" style={{ fontFamily: 'var(--font-inter)' }}>
            Join thousands of RUPP students, lecturers, and staff already using ProjectFlow. Free for the entire university community.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center relative z-10">
            <button onClick={() => navigate('dashboard')} className="btn-saas-primary flex items-center gap-2" style={{ fontFamily: 'var(--font-inter)' }}>
              Open Dashboard <ArrowRight className="h-4 w-4 btn-arrow" />
            </button>
            <button onClick={() => navigate('news')} className="btn-saas-secondary" style={{ fontFamily: 'var(--font-inter)' }}>
              Browse Campus News
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export function LandingView() {
  return (
    <MarketingShell>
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
    </MarketingShell>
  )
}
