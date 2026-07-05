'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles, ArrowRight, FileText, TrendingUp, MessageSquare, FolderLock,
  Bell, BarChart3, Check, ChevronRight, Quote, LayoutDashboard, Circle,
  Building2, MapPin, Globe, Calendar, Users, Award,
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

/* ── Tagline badge ── */
const TAGLINE = 'Manage. Collaborate. Graduate.'

/* ── Dashboard Preview Mockup ── */
function DashboardMockup() {
  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', active: true },
    { icon: FileText, label: 'Proposals', active: false },
    { icon: TrendingUp, label: 'Progress', active: false },
    { icon: Bell, label: 'Notifications', active: false },
    { icon: BarChart3, label: 'Analytics', active: false },
  ]
  return (
    <div className="saas-mockup">
      <div className="saas-mockup-bar">
        <div className="saas-mockup-dot" style={{ background: '#EF4444' }} />
        <div className="saas-mockup-dot" style={{ background: '#F59E0B' }} />
        <div className="saas-mockup-dot" style={{ background: '#22C55E' }} />
        <div className="ml-3 text-[11px] saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}>ProjectFlow — Dashboard</div>
      </div>
      <div className="flex" style={{ minHeight: 300 }}>
        <div className="saas-mockup-sidebar hidden sm:block" style={{ width: 170 }}>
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
        <div className="flex-1 p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Projects', value: '12', icon: FileText },
              { label: 'Reviews', value: '8', icon: MessageSquare },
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
          <div className="saas-mockup-stat">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-medium saas-text" style={{ fontFamily: 'var(--font-inter)' }}>Active Projects</span>
              <Circle className="h-2 w-2 fill-[#22C55E] text-[#22C55E]" />
            </div>
            <div className="space-y-1.5">
              {[
                { name: 'Neural Compression', progress: 75 },
                { name: 'Khmer NLP Toolkit', progress: 45 },
                { name: 'Smart Greenhouse IoT', progress: 90 },
              ].map((p) => (
                <div key={p.name} className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 rounded-full bg-[var(--saas-border)] overflow-hidden">
                    <div className="h-full bg-[#10B981] rounded-full" style={{ width: `${p.progress}%` }} />
                  </div>
                  <span className="text-[9px] saas-text-2 w-24 truncate" style={{ fontFamily: 'var(--font-inter)' }}>{p.name}</span>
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
    <section className="saas-section pt-6 pb-10 sm:pt-12 sm:pb-16 lg:pt-20 lg:pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-2 gap-8 sm:gap-12 lg:gap-16 items-center">
          {/* Left: headline + CTAs */}
          <div className="min-w-0">
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0,0,0.2,1] }}>
              <span className="saas-badge">
                <Sparkles className="h-3 w-3" />
                {TAGLINE}
              </span>
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: 0.04, ease: [0,0,0.2,1] }}
              className="saas-display mt-4 sm:mt-6" style={{ fontFamily: 'var(--font-inter)' }}
            >
              Transforming Final Year Project Management at{' '}
              <span className="saas-text-emerald">RUPP</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: 0.08, ease: [0,0,0.2,1] }}
              className="saas-body mt-4 sm:mt-6" style={{ fontFamily: 'var(--font-inter)' }}
            >
              ProjectFlow is a centralized platform developed for the Royal University of Phnom Penh to simplify Final Year Project management from proposal submission to final defense. Students, supervisors, and administrators can collaborate through one secure and modern platform.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: 0.12, ease: [0,0,0.2,1] }}
              className="mt-6 sm:mt-8 flex flex-col sm:flex-row gap-3"
            >
              <button onClick={() => navigate('dashboard')} className="btn-saas-primary flex items-center justify-center gap-2" style={{ fontFamily: 'var(--font-inter)' }}>
                Explore Platform <ArrowRight className="h-4 w-4 btn-arrow" />
              </button>
              <button onClick={() => navigate('faq')} className="btn-saas-secondary flex items-center justify-center gap-2" style={{ fontFamily: 'var(--font-inter)' }}>
                Learn More
              </button>
            </motion.div>
          </div>

          {/* Right: dashboard mockup — hidden on mobile so hero fits first viewport */}
          <motion.div
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.15, ease: [0,0,0.2,1] }}
            className="min-w-0 hidden sm:block"
          >
            <DashboardMockup />
          </motion.div>
        </div>
      </div>
    </section>
  )
}

/* ── About RUPP ── */
const RUPP_INFO = [
  { icon: Calendar, label: 'Established', value: '1960' },
  { icon: Building2, label: 'University Type', value: 'Public University' },
  { icon: MapPin, label: 'Location', value: 'Phnom Penh, Cambodia' },
  { icon: Users, label: 'Faculties', value: '8' },
  { icon: Award, label: 'Institutes', value: '2' },
  { icon: Globe, label: 'Official Website', value: 'www.rupp.edu.kh' },
]

function AboutRUPP() {
  return (
    <section className="saas-section border-y border-[var(--saas-border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.25, ease: [0,0,0.2,1] }} className="max-w-2xl mb-10">
          <div className="saas-eyebrow mb-3" style={{ fontFamily: 'var(--font-inter)' }}>About the University</div>
          <h2 className="saas-heading mb-4" style={{ fontFamily: 'var(--font-inter)' }}>About Royal University of Phnom Penh</h2>
          <p className="saas-body" style={{ fontFamily: 'var(--font-inter)' }}>
            Founded in 1960, the Royal University of Phnom Penh (RUPP) is Cambodia&apos;s oldest and largest public university. RUPP is committed to excellence in education, research, innovation, and digital transformation.
          </p>
          <p className="saas-body mt-3" style={{ fontFamily: 'var(--font-inter)' }}>
            ProjectFlow supports this vision by providing a centralized platform for managing Final Year Projects efficiently and transparently.
          </p>
        </motion.div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {RUPP_INFO.map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ duration: 0.25, delay: i * 0.05, ease: [0,0,0.2,1] }}
            >
              <div className="saas-card p-5">
                <div className="saas-icon h-10 w-10 rounded-xl grid place-items-center mb-3" style={{ background: 'color-mix(in srgb, var(--saas-emerald) 10%, transparent)' }}>
                  <item.icon className="h-5 w-5 saas-text-emerald" />
                </div>
                <div className="text-xs saas-text-2 mb-0.5" style={{ fontFamily: 'var(--font-inter)' }}>{item.label}</div>
                <div className="font-semibold saas-text" style={{ fontFamily: 'var(--font-inter)' }}>{item.value}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── Why ProjectFlow ── */
const WHY_FEATURES = [
  { icon: FileText, title: 'Project Proposal', desc: 'Submit and manage project proposals online.' },
  { icon: TrendingUp, title: 'Progress Tracking', desc: 'Monitor weekly project progress from proposal to completion.' },
  { icon: MessageSquare, title: 'Supervisor Feedback', desc: 'Receive feedback and approval directly from supervisors.' },
  { icon: FolderLock, title: 'Document Management', desc: 'Store proposals, reports, presentations, and supporting documents securely.' },
  { icon: Bell, title: 'Notifications', desc: 'Stay informed about deadlines, approvals, and important updates.' },
  { icon: BarChart3, title: 'Analytics', desc: 'View project statistics and management insights.' },
]

function WhyProjectFlow() {
  return (
    <section className="saas-section">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.25, ease: [0,0,0.2,1] }} className="text-center mb-12">
          <div className="saas-eyebrow mb-3" style={{ fontFamily: 'var(--font-inter)' }}>Why ProjectFlow</div>
          <h2 className="saas-heading" style={{ fontFamily: 'var(--font-inter)' }}>Everything you need to manage FYPs</h2>
        </motion.div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {WHY_FEATURES.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.25, delay: i * 0.05, ease: [0,0,0.2,1] }}>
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

/* ── Faculties ── */
const FACULTIES = [
  'Faculty of Science',
  'Faculty of Engineering',
  'Faculty of Social Sciences and Humanities',
  'Faculty of Development Studies',
  'Faculty of Education',
  'Faculty of Business',
  'Faculty of Law and Economics',
  'Faculty of Foreign Languages',
]

const FACULTY_IMAGES = [
  '1532187863486-abf9dbbb1b0f',
  '1581092160562-40aa08e78837',
  '1521587760476-6c12a4b040da',
  '1497486751825-1233686d5d80',
  '1503676260728-1c00da094a0b',
  '1454165804606-c3d57bc86b40',
  '1564013799919-ab600027ffc6',
  '1517048676732-d65bc937f952',
]

function FacultiesSection() {
  const { navigate } = useAppStore()
  return (
    <section className="saas-section border-y border-[var(--saas-border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.25, ease: [0,0,0.2,1] }} className="text-center mb-12">
          <div className="saas-eyebrow mb-3" style={{ fontFamily: 'var(--font-inter)' }}>Faculties</div>
          <h2 className="saas-heading" style={{ fontFamily: 'var(--font-inter)' }}>Serving all faculties at RUPP</h2>
        </motion.div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {FACULTIES.map((name, i) => (
            <motion.button
              key={name}
              initial={{ opacity: 0, y: 6 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ duration: 0.2, delay: i * 0.05, ease: [0,0,0.2,1] }}
              onClick={() => navigate('departments')}
              className="text-left group"
            >
              <div className="saas-card overflow-hidden">
                <SmartImage src={img(FACULTY_IMAGES[i % FACULTY_IMAGES.length], 400, 300)} alt={name} className="aspect-square" />
                <div className="p-3">
                  <div className="font-semibold text-sm leading-tight line-clamp-2 saas-text group-hover:saas-text-emerald transition-colors" style={{ fontFamily: 'var(--font-inter)' }}>{name}</div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── Benefits ── */
const BENEFITS = [
  'Centralized Project Management',
  'Secure Document Storage',
  'Real-Time Progress Tracking',
  'Role-Based Access',
  'Digital Approval Workflow',
  'Responsive Modern Interface',
]

function BenefitsSection() {
  return (
    <section className="saas-section">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.25, ease: [0,0,0.2,1] }} className="text-center mb-10">
          <div className="saas-eyebrow mb-3" style={{ fontFamily: 'var(--font-inter)' }}>Benefits</div>
          <h2 className="saas-heading" style={{ fontFamily: 'var(--font-inter)' }}>Why universities choose ProjectFlow</h2>
        </motion.div>
        <div className="grid sm:grid-cols-2 gap-4">
          {BENEFITS.map((b, i) => (
            <motion.div
              key={b}
              initial={{ opacity: 0, y: 6 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ duration: 0.2, delay: i * 0.05, ease: [0,0,0.2,1] }}
            >
              <div className="saas-card p-5 flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg grid place-items-center shrink-0" style={{ background: 'color-mix(in srgb, var(--saas-emerald) 12%, transparent)' }}>
                  <Check className="h-4 w-4 saas-text-emerald" />
                </div>
                <span className="font-medium saas-text" style={{ fontFamily: 'var(--font-inter)' }}>{b}</span>
              </div>
            </motion.div>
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
          <h2 className="saas-heading relative z-10" style={{ fontFamily: 'var(--font-inter)' }}>Ready to transform your FYP workflow?</h2>
          <p className="saas-body mx-auto mt-4 relative z-10 max-w-lg" style={{ fontFamily: 'var(--font-inter)' }}>
            Join RUPP students, lecturers, and staff on ProjectFlow. {TAGLINE}
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center relative z-10">
            <button onClick={() => navigate('dashboard')} className="btn-saas-primary flex items-center gap-2" style={{ fontFamily: 'var(--font-inter)' }}>
              Explore Platform <ArrowRight className="h-4 w-4 btn-arrow" />
            </button>
            <button onClick={() => navigate('faq')} className="btn-saas-secondary" style={{ fontFamily: 'var(--font-inter)' }}>
              Learn More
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
      <AboutRUPP />
      <WhyProjectFlow />
      <FacultiesSection />
      <BenefitsSection />
      <FinalCTA />
    </MarketingShell>
  )
}
