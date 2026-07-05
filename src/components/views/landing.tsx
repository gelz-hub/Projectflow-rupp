'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles, ArrowRight, Newspaper, FolderKanban, BarChart3, CalendarDays,
  Bell, Building2, Check, ChevronRight, Quote, Zap, Users, FileText, Award,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion'
import { AnimatedCounter, SmartImage } from '@/components/ui-shared'
import { useFetch } from '@/hooks/use-fetch'
import { MarketingShell } from '@/components/app/marketing-shell'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'

const img = (q: string, w = 1200, h = 800) =>
  `https://images.unsplash.com/photo-${q}?auto=format&fit=crop&w=${w}&h=${h}&q=80`

const FEATURES = [
  { icon: Newspaper, title: 'News & Content Hub', desc: 'Nine content types — news, announcements, events, research, scholarships — in a beautiful, filterable masonry layout.' },
  { icon: FolderKanban, title: 'Project Workspace', desc: 'Rich project cards with progress rings, animated timelines, Kanban views, and a supervisor review queue.' },
  { icon: BarChart3, title: 'Beautiful Analytics', desc: 'GitHub-style contribution heatmaps, submission trends, and interactive charts that adapt to dark mode.' },
  { icon: CalendarDays, title: 'Modern Calendar', desc: 'Personal events plus global university events in month, week, day, and agenda views with color coding.' },
  { icon: Bell, title: 'Real-time Notifications', desc: 'A polished notification center with priority chips, filters, live polling, and per-notification actions.' },
  { icon: Building2, title: 'Faculty Profiles', desc: 'Each RUPP faculty gets a rich profile page with faculty members, projects, and latest news.' },
]

const STATS = [
  { label: 'Active Students', value: 12400, suffix: '+', trend: '+8%', desc: 'Across 8 faculties', spark: [40, 55, 48, 62, 70, 68, 82, 90, 95] },
  { label: 'Research Projects', value: 860, suffix: '+', trend: '+12%', desc: 'Currently tracked', spark: [20, 35, 40, 38, 55, 60, 75, 80, 88] },
  { label: 'Faculties & Institutes', value: 8, suffix: '', trend: 'All onboard', desc: 'ITE, IISPP, IFL, FOS, FOE, FDS, Ed, FSSH', spark: [6, 6, 7, 7, 7, 8, 8, 8, 8] },
  { label: 'Publications', value: 1200, suffix: '+', trend: '+15%', desc: 'Research papers indexed', spark: [80, 110, 140, 180, 220, 280, 340, 420, 500] },
]

const FAQS = [
  { q: 'Who can use ProjectFlow?', a: 'Every student, lecturer, and staff member at the Royal University of Phnom Penh. One account gives access to news, projects, departments, events, and analytics across all faculties.' },
  { q: 'Which faculties are included?', a: 'All eight: IT Engineering (ITE), Institute for International Studies and Public Policy (IISPP), Institute of Foreign Languages (IFL), Faculty of Science (FOS), Faculty of Engineering (FOE), Faculty of Development Studies (FDS), Faculty of Education, and Faculty of Social Science and Humanities (FSSH).' },
  { q: 'Does it support Khmer language?', a: 'The interface is in English. Content can be posted in both Khmer and English, and the platform handles Khmer Unicode throughout.' },
  { q: 'Is my data safe?', a: 'All data stays within the university\u2019s control, with role-based access and encryption in transit and at rest, following IT and data-protection policies.' },
  { q: 'Is there training for lecturers and students?', a: 'Yes — live sessions, short video tutorials, an in-product onboarding flow, and a dedicated contact in the campus IT team.' },
  { q: 'How much does it cost?', a: 'Nothing. ProjectFlow is free for all RUPP students, lecturers, and staff — it is an internal university platform.' },
]

// ── Premium sparkline ──
function Sparkline({ data, color = '#10B981' }: { data: number[]; color?: string }) {
  const w = 80, h = 28
  const max = Math.max(...data), min = Math.min(...data)
  const range = max - min || 1
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(' ')
  return (
    <svg width={w} height={h} className="opacity-60">
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ── Hero ──
function Hero() {
  const { navigate } = useAppStore()
  return (
    <section className="relative overflow-hidden premium-section pt-16 pb-20 lg:pt-24 lg:pb-32">
      {/* Background layers */}
      <div className="absolute inset-0 premium-grid" />
      <div className="glow-emerald" style={{ width: 500, height: 500, top: -100, left: '10%', background: 'radial-gradient(circle, rgba(16,185,129,0.15) 0%, transparent 70%)' }} />
      <div className="glow-amber" style={{ width: 400, height: 400, top: 50, right: '5%', background: 'radial-gradient(circle, rgba(245,158,11,0.10) 0%, transparent 70%)' }} />

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="premium-badge">
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
            Royal University of Phnom Penh
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="premium-display mt-6"
          style={{ fontFamily: 'var(--font-inter)' }}
        >
          Manage Final Year Projects
          <br />
          <span className="text-[#10B981]">beautifully.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="premium-body mx-auto mt-6"
          style={{ fontFamily: 'var(--font-inter)' }}
        >
          One platform for every RUPP faculty. Project proposals, weekly reports, real-time messaging, calendar, analytics — designed to bring students, supervisors, and administrators together.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="mt-8 flex flex-col sm:flex-row gap-3 justify-center"
        >
          <button onClick={() => navigate('dashboard')} className="btn-premium-primary flex items-center gap-2" style={{ fontFamily: 'var(--font-inter)' }}>
            Open Dashboard <ArrowRight className="h-4 w-4 btn-arrow" />
          </button>
          <button onClick={() => navigate('news')} className="btn-premium-secondary" style={{ fontFamily: 'var(--font-inter)' }}>
            Read Campus News
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-[#94A3B8]"
          style={{ fontFamily: 'var(--font-inter)' }}
        >
          <div className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#22C55E]" /> Free for students</div>
          <div className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#22C55E]" /> One RUPP login</div>
          <div className="flex items-center gap-1.5"><Check className="h-4 w-4 text-[#22C55E]" /> 8 faculties</div>
        </motion.div>
      </div>

      {/* Image collage */}
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, delay: 0.4 }}
        className="relative max-w-5xl mx-auto px-4 sm:px-6 mt-16"
      >
        <div className="grid grid-cols-12 gap-3 sm:gap-4">
          <div className="col-span-7 row-span-2 rounded-2xl overflow-hidden border border-[#2A3441] shadow-2xl">
            <SmartImage src={img('1517694712202-14dd9538aa97', 1200, 700)} alt="RUPP Campus" className="aspect-[16/9]" />
          </div>
          <div className="col-span-5 rounded-2xl overflow-hidden border border-[#2A3441] shadow-xl">
            <SmartImage src={img('1523050854058-8df90110c9f1', 600, 400)} alt="Library" className="aspect-[3/2]" />
          </div>
          <div className="col-span-5 rounded-2xl overflow-hidden border border-[#2A3441] shadow-xl">
            <SmartImage src={img('1540575467063-178a50c2df87', 600, 400)} alt="Event" className="aspect-[3/2]" />
          </div>
        </div>
      </motion.div>
    </section>
  )
}

// ── Trusted by strip ──
function TrustedBy() {
  return (
    <section className="py-8 border-y border-[#2A3441]/40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center text-xs font-semibold uppercase tracking-wider text-[#94A3B8] mb-4" style={{ fontFamily: 'var(--font-inter)' }}>
          Used across every faculty at RUPP
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          {['ITE', 'IISPP', 'IFL', 'FOS', 'FOE', 'FDS', 'Education', 'FSSH'].map((p) => (
            <span key={p} className="text-base sm:text-lg font-bold tracking-tight text-[#94A3B8]/60 hover:text-[#94A3B8] transition-colors" style={{ fontFamily: 'var(--font-inter)' }}>{p}</span>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Features ──
function Features() {
  return (
    <section className="premium-section">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div className="premium-eyebrow mb-3" style={{ fontFamily: 'var(--font-inter)' }}>Everything you need</div>
          <h2 className="premium-heading" style={{ fontFamily: 'var(--font-inter)' }}>One platform for the entire campus</h2>
          <p className="premium-body mx-auto mt-4" style={{ fontFamily: 'var(--font-inter)' }}>
            From research projects to campus news, ProjectFlow brings every academic workflow into a single, beautifully designed workspace.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
            >
              <div className="premium-card p-6 h-full">
                <div className="premium-card-inner-glow" />
                <div className="premium-icon h-11 w-11 rounded-xl bg-[#10B981]/10 grid place-items-center mb-4">
                  <f.icon className="h-5 w-5 text-[#10B981]" />
                </div>
                <h3 className="font-semibold text-lg mb-1.5 text-[#F8FAFC]" style={{ fontFamily: 'var(--font-inter)' }}>{f.title}</h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed" style={{ fontFamily: 'var(--font-inter)' }}>{f.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Statistics ──
function Stats() {
  return (
    <section className="premium-section border-y border-[#2A3441]/40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <div className="premium-stat-card">
                <div className="flex items-end justify-between mb-1">
                  <AnimatedCounter value={s.value} suffix={s.suffix} className="text-3xl lg:text-4xl font-bold tracking-tight text-[#F8FAFC]" />
                  <Sparkline data={s.spark} />
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-medium text-[#22C55E]">{s.trend}</span>
                  <span className="text-xs text-[#94A3B8]">{s.label}</span>
                </div>
                <div className="text-[11px] text-[#94A3B8]/70 mt-0.5">{s.desc}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── News section ──
interface ContentItem {
  id: string; type: string; title: string; excerpt: string; coverImage: string
  authorName: string; authorAvatar: string; readTime: number; createdAt: string
  category: string
}

function NewsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: ContentItem[] }>('/api/contents?type=NEWS&limit=3')
  const items = data?.items ?? []
  return (
    <section className="premium-section">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-10">
          <div>
            <div className="premium-eyebrow mb-2" style={{ fontFamily: 'var(--font-inter)' }}>Latest news</div>
            <h2 className="premium-heading" style={{ fontFamily: 'var(--font-inter)' }}>What's happening at RUPP</h2>
          </div>
          <button onClick={() => navigate('news')} className="hidden sm:flex items-center gap-1 text-sm text-[#10B981] hover:gap-2 transition-all" style={{ fontFamily: 'var(--font-inter)' }}>
            View all <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {items.map((n, i) => (
            <motion.button
              key={n.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              onClick={() => navigate('news-detail', { id: n.id })}
              className="text-left group"
            >
              <div className="premium-card overflow-hidden h-full">
                <div className="premium-card-inner-glow" />
                <SmartImage src={n.coverImage} alt={n.title} className="aspect-[16/9]" />
                <div className="p-5">
                  <span className="inline-block text-[11px] font-medium text-[#10B981] bg-[#10B981]/10 px-2 py-0.5 rounded-full mb-3" style={{ fontFamily: 'var(--font-inter)' }}>{n.category}</span>
                  <h3 className="font-semibold text-base leading-snug mb-2 text-[#F8FAFC] group-hover:text-[#10B981] transition-colors line-clamp-2" style={{ fontFamily: 'var(--font-inter)' }}>{n.title}</h3>
                  <p className="text-sm text-[#94A3B8] line-clamp-2 mb-3" style={{ fontFamily: 'var(--font-inter)' }}>{n.excerpt}</p>
                  <div className="flex items-center gap-2 text-xs text-[#94A3B8]" style={{ fontFamily: 'var(--font-inter)' }}>
                    <Avatar className="h-5 w-5"><AvatarImage src={n.authorAvatar} /><AvatarFallback>{n.authorName[0]}</AvatarFallback></Avatar>
                    <span className="font-medium text-[#F8FAFC]">{n.authorName}</span>
                    <span>·</span>
                    <span>{format(new Date(n.createdAt), 'MMM d')}</span>
                    <span>·</span>
                    <span>{n.readTime} min</span>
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

// ── Events section ──
function EventsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: ContentItem[] }>('/api/contents?type=EVENT&limit=4')
  const items = data?.items ?? []
  return (
    <section className="premium-section border-y border-[#2A3441]/40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <div className="premium-eyebrow mb-2" style={{ fontFamily: 'var(--font-inter)' }}>Upcoming events</div>
          <h2 className="premium-heading" style={{ fontFamily: 'var(--font-inter)' }}>Mark your calendar</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((e, i) => (
            <motion.button
              key={e.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              onClick={() => navigate('news-detail', { id: e.id })}
              className="text-left group"
            >
              <div className="premium-card overflow-hidden h-full">
                <div className="premium-card-inner-glow" />
                <div className="relative">
                  <SmartImage src={e.coverImage} alt={e.title} className="aspect-[4/3]" />
                  {e.eventDate && (
                    <div className="absolute top-3 left-3 rounded-lg bg-[#0B0F14]/90 backdrop-blur px-2.5 py-1.5 text-center shadow-lg">
                      <div className="text-xs font-semibold uppercase text-[#F59E0B] leading-none">{format(new Date(e.eventDate), 'MMM')}</div>
                      <div className="text-lg font-bold text-[#F8FAFC] leading-none mt-0.5">{format(new Date(e.eventDate), 'd')}</div>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <span className="inline-block text-[11px] font-medium text-[#F59E0B] bg-[#F59E0B]/10 px-2 py-0.5 rounded-full mb-2" style={{ fontFamily: 'var(--font-inter)' }}>{e.category}</span>
                  <h3 className="font-semibold text-sm leading-snug line-clamp-2 text-[#F8FAFC]" style={{ fontFamily: 'var(--font-inter)' }}>{e.title}</h3>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Projects section ──
interface ProjectItem {
  id: string; title: string; description: string; coverImage: string
  progress: number; supervisorName: string
}

function ProjectsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: ProjectItem[] }>('/api/projects?featured=true&limit=3')
  const items = data?.items ?? []
  return (
    <section className="premium-section">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <div className="premium-eyebrow mb-2" style={{ fontFamily: 'var(--font-inter)' }}>Project showcase</div>
          <h2 className="premium-heading" style={{ fontFamily: 'var(--font-inter)' }}>Research that pushes boundaries</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {items.map((p, i) => (
            <motion.button
              key={p.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              onClick={() => navigate('project-detail', { id: p.id })}
              className="text-left group"
            >
              <div className="premium-card overflow-hidden h-full">
                <div className="premium-card-inner-glow" />
                <div className="relative">
                  <SmartImage src={p.coverImage} alt={p.title} className="aspect-[16/10]" />
                  <div className="absolute bottom-3 right-3 rounded-full bg-[#0B0F14]/90 backdrop-blur p-1 shadow-lg">
                    <div className="relative h-12 w-12 grid place-items-center">
                      <svg width="48" height="48" className="-rotate-90">
                        <circle cx="24" cy="24" r="20" fill="none" stroke="#2A3441" strokeWidth="3" />
                        <circle cx="24" cy="24" r="20" fill="none" stroke="#10B981" strokeWidth="3" strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * 20}
                          strokeDashoffset={2 * Math.PI * 20 * (1 - p.progress / 100)}
                          style={{ transition: 'stroke-dashoffset 0.7s ease' }}
                        />
                      </svg>
                      <span className="absolute text-xs font-bold text-[#F8FAFC]">{p.progress}%</span>
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="font-semibold text-base leading-snug mb-2 text-[#F8FAFC] group-hover:text-[#10B981] transition-colors line-clamp-2" style={{ fontFamily: 'var(--font-inter)' }}>{p.title}</h3>
                  <p className="text-sm text-[#94A3B8] line-clamp-2 mb-3" style={{ fontFamily: 'var(--font-inter)' }}>{p.description}</p>
                  <div className="text-xs text-[#94A3B8]" style={{ fontFamily: 'var(--font-inter)' }}>Supervised by <span className="font-medium text-[#F8FAFC]">{p.supervisorName}</span></div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Departments strip ──
interface DeptItem { id: string; name: string; coverImage: string; studentCount: number }
function DepartmentsSection() {
  const { navigate } = useAppStore()
  const { data } = useFetch<{ items: DeptItem[] }>('/api/departments')
  const items = (data?.items ?? []).slice(0, 8)
  return (
    <section className="premium-section border-y border-[#2A3441]/40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <div className="premium-eyebrow mb-2" style={{ fontFamily: 'var(--font-inter)' }}>Faculties & Institutes</div>
          <h2 className="premium-heading" style={{ fontFamily: 'var(--font-inter)' }}>A home for every discipline</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map((d, i) => (
            <motion.button
              key={d.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              onClick={() => navigate('department-detail', { id: d.id })}
              className="text-left group"
            >
              <div className="premium-card overflow-hidden">
                <div className="premium-card-inner-glow" />
                <SmartImage src={d.coverImage} alt={d.name} className="aspect-square" />
                <div className="p-3">
                  <div className="font-semibold text-sm leading-tight line-clamp-2 text-[#F8FAFC] group-hover:text-[#10B981] transition-colors" style={{ fontFamily: 'var(--font-inter)' }}>{d.name}</div>
                  <div className="text-[11px] text-[#94A3B8] mt-1" style={{ fontFamily: 'var(--font-inter)' }}>{d.studentCount.toLocaleString()} students</div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Testimonials ──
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
    <section className="premium-section">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <Quote className="h-10 w-10 mx-auto text-[#10B981]/30 mb-6" />
        <motion.blockquote
          key={cur.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-xl sm:text-2xl font-medium leading-relaxed tracking-tight text-[#F8FAFC]"
          style={{ fontFamily: 'var(--font-inter)' }}
        >
          &ldquo;{cur.quote}&rdquo;
        </motion.blockquote>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Avatar className="h-11 w-11"><AvatarImage src={cur.avatar} /><AvatarFallback>{cur.author[0]}</AvatarFallback></Avatar>
          <div className="text-left">
            <div className="font-semibold text-[#F8FAFC]" style={{ fontFamily: 'var(--font-inter)' }}>{cur.author}</div>
            <div className="text-sm text-[#94A3B8]" style={{ fontFamily: 'var(--font-inter)' }}>{cur.role}</div>
          </div>
        </div>
        <div className="mt-6 flex justify-center gap-1.5">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={cn('h-1.5 rounded-full transition-all', i === idx ? 'w-6 bg-[#10B981]' : 'w-1.5 bg-[#2A3441]')}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

// ── FAQ ──
function FAQ() {
  return (
    <section className="premium-section border-t border-[#2A3441]/40">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <div className="premium-eyebrow mb-2" style={{ fontFamily: 'var(--font-inter)' }}>FAQ</div>
          <h2 className="premium-heading" style={{ fontFamily: 'var(--font-inter)' }}>Frequently asked questions</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
            >
              <div className="premium-card p-5">
                <div className="premium-card-inner-glow" />
                <details className="group">
                  <summary className="font-medium text-[#F8FAFC] cursor-pointer flex items-center justify-between list-none" style={{ fontFamily: 'var(--font-inter)' }}>
                    {f.q}
                    <ChevronRight className="h-4 w-4 text-[#94A3B8] group-open:rotate-90 transition-transform shrink-0 ml-2" />
                  </summary>
                  <p className="mt-3 text-sm text-[#94A3B8] leading-relaxed" style={{ fontFamily: 'var(--font-inter)' }}>{f.a}</p>
                </details>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Partners ──
function Partners() {
  return (
    <section className="py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center text-xs font-semibold uppercase tracking-wider text-[#94A3B8] mb-4" style={{ fontFamily: 'var(--font-inter)' }}>
          RUPP students go on to internships &amp; careers at
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6">
          {['Ministry of Education', 'ACLEDDA', 'ABA Bank', 'Smart Axiata', 'UNDP', 'WHO', 'USAID', 'JICA'].map((p) => (
            <div key={p} className="text-xs sm:text-sm font-bold tracking-tight text-[#94A3B8]/40 hover:text-[#94A3B8]/70 transition-colors" style={{ fontFamily: 'var(--font-inter)' }}>{p}</div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Final CTA ──
function FinalCTA() {
  const { navigate } = useAppStore()
  return (
    <section className="premium-section">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="premium-cta p-10 sm:p-16 text-center">
          <h2 className="premium-heading relative z-10" style={{ fontFamily: 'var(--font-inter)' }}>Ready to bring RUPP together?</h2>
          <p className="premium-body mx-auto mt-4 relative z-10" style={{ fontFamily: 'var(--font-inter)' }}>
            Join thousands of RUPP students, lecturers, and staff already using ProjectFlow. Free for the entire university community.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center relative z-10">
            <button onClick={() => navigate('dashboard')} className="btn-premium-primary flex items-center gap-2" style={{ fontFamily: 'var(--font-inter)' }}>
              Open Dashboard <ArrowRight className="h-4 w-4 btn-arrow" />
            </button>
            <button onClick={() => navigate('news')} className="btn-premium-secondary" style={{ fontFamily: 'var(--font-inter)' }}>
              Browse Campus News
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Main export ──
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
