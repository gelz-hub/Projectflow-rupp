'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Newspaper, FolderKanban, BarChart3, CalendarDays, Bell, Building2,
  Check, ArrowRight, Zap, Users, FileText, Award, GitBranch, Sparkles,
  LayoutDashboard, Images, Video, GraduationCap,
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MarketingShell } from '@/components/app/marketing-shell'
import { SectionHeading, SmartImage } from '@/components/ui-shared'

const img = (q: string, w = 1200, h = 800) =>
  `https://images.unsplash.com/photo-${q}?auto=format&fit=crop&w=${w}&h=${h}&q=80`

const FEATURE_GROUPS = [
  {
    eyebrow: 'Content & Communication',
    title: 'Everything that happens on campus, in one feed',
    description: 'A rich content hub for news, announcements, events, research, scholarships, seminars, workshops, and competitions — beautifully presented and filterable by type.',
    icon: Newspaper,
    image: '1523050854058-8df90110c9f1',
    features: [
      'Pinterest-style masonry news cards with cover images',
      '9 content types: news, announcements, events, research, scholarships, seminars, workshops, calendar, competitions',
      'Bookmark, like, and share every article',
      'Threaded comments with reply support',
      'Image gallery with lightbox and keyboard navigation',
    ],
  },
  {
    eyebrow: 'Projects & Research',
    title: 'Rich project cards, not plain data tables',
    description: 'Every research project is a visual card with cover image, progress ring, status, supervisor, team members, and an animated lifecycle timeline.',
    icon: FolderKanban,
    image: '1518770660439-4636190af475',
    features: [
      'Cover image + circular progress ring on every card',
      'Status pills: In Progress, Under Review, Completed, Overdue',
      'Deadline urgency coloring (red <3d, amber <7d)',
      'Grid and Kanban views with drag-and-drop',
      'Animated 9-step project timeline (Proposal → Completed)',
      'Files tab with drag-and-drop upload zone',
    ],
  },
  {
    eyebrow: 'Analytics & Insights',
    title: 'GitHub-level contribution visualizations',
    description: 'A complete analytics suite with activity heatmaps, contribution graphs, submission trends, and interactive charts that adapt to dark mode.',
    icon: BarChart3,
    image: '1551288049-bebda4e38f71',
    features: [
      '53×7 activity heatmap calendar (GitHub-style)',
      'Submission trend area charts with gradients',
      'Project status donut distribution',
      'Weekly activity grouped bar charts',
      'Department distribution horizontal bars',
      'All charts use CSS variables — dark mode aware',
    ],
  },
  {
    eyebrow: 'Calendar & Meetings',
    title: 'A modern calendar with four view modes',
    description: 'Month, week, day, and agenda views with event color-coding, conflict detection, mini calendar sidebar, and .ics export.',
    icon: CalendarDays,
    image: '1506784983877-45594efa4cbe',
    features: [
      'Month / Week / Day / Agenda view toggle',
      '8 event types with color coding',
      'Mini calendar sidebar for quick navigation',
      'Meeting module with agenda, notes, action items',
      'Recording links and file attachments',
      'Export to .ics / Google Calendar',
    ],
  },
  {
    eyebrow: 'People & Departments',
    title: 'Portfolio-style profiles for every student',
    description: 'Student profiles feel like a mix of GitHub, LinkedIn, and Dribbble — with skills, badges, certificates, publications, and activity timelines.',
    icon: GraduationCap,
    image: '1522202176988-66273c2fd55f',
    features: [
      'Cover banner + large avatar + social links',
      'Skills with proficiency progress bars',
      'Achievement badges and certificates grid',
      'Supervisor card and team member avatars',
      'Project progress rings and activity timeline',
      'Faculty profiles with mission and research highlights',
    ],
  },
  {
    eyebrow: 'Notifications & Search',
    title: 'Real-time feel, keyboard-first navigation',
    description: 'A polished notification center with priority chips and live polling, plus a command palette (Ctrl+K) for instant global search.',
    icon: Bell,
    image: '1517245386807-bb43f82c33c4',
    features: [
      'Notification bell popover with unread badge',
      'Priority chips: Urgent, Important, Normal',
      'Filter tabs: All, Unread, Mentions, System',
      'Ctrl+K command palette with grouped results',
      'Recent searches persisted in local storage',
      '30-second polling for real-time feel',
    ],
  },
]

const ADDITIONAL = [
  { icon: LayoutDashboard, title: 'Image-rich Dashboard', desc: 'Metric cards with sparklines, defense card, progress rings, activity feed, and 8 toggleable widgets.' },
  { icon: Images, title: 'University Gallery', desc: 'Masonry layout with category filtering and keyboard-navigable lightbox.' },
  { icon: Video, title: 'Meeting Module', desc: 'Agenda, notes, action items, file attachments, and recording links.' },
  { icon: Users, title: 'Dashboard Personalization', desc: 'Drag widgets, toggle visibility, pin favourites — preferences persist.' },
  { icon: GitBranch, title: 'Activity Feed', desc: 'GitHub-style feed with verb-colored actions and filter tabs.' },
  { icon: Award, title: 'Empty States', desc: 'Custom illustrated empty states for every module — never a blank container.' },
]

export function FeaturesView() {
  const { navigate } = useAppStore()
  return (
    <MarketingShell>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="absolute top-1/4 -left-32 h-72 w-72 rounded-full bg-primary/20 blur-3xl animate-float" />
        <div className="absolute top-1/3 -right-32 h-80 w-80 rounded-full bg-accent/20 blur-3xl animate-float" style={{ animationDelay: '1s' }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full liquid-glass px-3 py-1 text-xs font-medium text-muted-foreground mb-6"
          >
            <Sparkles className="h-3 w-3 text-primary" />
            Features
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.05 }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05] max-w-3xl"
          >
            Every feature built for <span className="text-gradient">how RUPP works.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl leading-relaxed"
          >
            From the news hub to the analytics dashboard, every module is designed to be image-rich, fast, and genuinely useful for students, lecturers, and staff across all 8 RUPP faculties.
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
            <Button size="lg" variant="outline" onClick={() => navigate('faq')} className="h-12 px-6 text-base">
              Read the FAQ
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Feature groups */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-20 space-y-24">
        {FEATURE_GROUPS.map((g, i) => (
          <motion.section
            key={g.title}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: i * 0.05 }}
            className={'grid lg:grid-cols-2 gap-10 items-center ' + (i % 2 === 1 ? 'lg:grid-flow-dense' : '')}
          >
            <div className={i % 2 === 1 ? 'lg:col-start-2' : ''}>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-3">
                <g.icon className="h-4 w-4" />
                {g.eyebrow}
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">{g.title}</h2>
              <p className="text-muted-foreground text-lg leading-relaxed mb-6">{g.description}</p>
              <ul className="space-y-2.5">
                {g.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm">
                    <Check className="h-4 w-4 text-success mt-0.5 shrink-0" />
                    <span className="text-foreground/90">{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={i % 2 === 1 ? 'lg:col-start-1 lg:row-start-1' : ''}>
              <div className="liquid-glass rounded-2xl p-2 shadow-xl">
                <SmartImage src={img(g.image, 1000, 650)} alt={g.title} className="aspect-[16/10] rounded-xl" />
              </div>
            </div>
          </motion.section>
        ))}
      </div>

      {/* Additional features grid */}
      <section className="py-20 bg-muted/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeading
            align="center"
            eyebrow="And much more"
            title="Built to feel like a premium product"
            description="Every detail considered — from micro-interactions to empty states to keyboard shortcuts."
          />
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {ADDITIONAL.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="liquid-glass liquid-glass-hover rounded-xl p-6"
              >
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary grid place-items-center mb-3">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl liquid-glass-primary p-10 sm:p-16 text-center">
            <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full glass-orb blur-2xl opacity-60 animate-float" />
            <div className="relative max-w-2xl mx-auto">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">See it in action</h2>
              <p className="mt-4 text-muted-foreground text-lg">
                Open the dashboard and explore everything RUPP ProjectFlow has to offer.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                <Button size="lg" onClick={() => navigate('dashboard')} className="h-12 px-6 text-base bg-primary text-primary-foreground">
                  Open dashboard <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
                <Button size="lg" variant="outline" onClick={() => navigate('faculties' as never)} className="h-12 px-6 text-base">
                  Browse faculties
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MarketingShell>
  )
}
