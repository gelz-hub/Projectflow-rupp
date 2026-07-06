'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  BarChart3, TrendingUp, TrendingDown, Download, FileText, GitCommit,
  GitPullRequest, Eye, Calendar as CalIcon, ArrowUpRight,
} from 'lucide-react'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  AnimatedCounter, Sparkline, SectionHeading,
} from '@/components/ui-shared'
import { useFetch } from '@/hooks/use-fetch'
import { toast } from 'sonner'
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts'

interface AnalyticsData {
  stats: { students: number; projects: number; departments: number; publications: number; events: number; news: number }
  metrics: {
    commits: number
    reviews: number
    submissions: number
    pendingReviews: number
    activeDays: number
    totalDays: number
  }
  heatmap: { date: string; count: number }[]
  weekly: { week: string; commits: number; reviews: number; submissions: number }[]
  monthly: { month: string; submissions: number; approvals: number }[]
  statusDist: { name: string; value: number }[]
  deptDist: { name: string; students: number; projects: number; publications: number }[]
}

const tooltipStyle = {
  backgroundColor: 'var(--popover)',
  border: '1px solid var(--border)',
  borderRadius: '8px',
  color: 'var(--popover-foreground)',
  fontSize: '12px',
}

const STATUS_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

const HEATMAP_LEVELS = [
  'bg-muted/60',
  'bg-primary/25',
  'bg-primary/45',
  'bg-primary/65',
  'bg-primary/85',
  'bg-primary',
]

function Heatmap({ data }: { data: { date: string; count: number }[] }) {
  const [hover, setHover] = React.useState<{ date: string; count: number } | null>(null)
  if (!data.length) return null
  // Build 53 weeks × 7 days grid
  const weeks: { date: string; count: number }[][] = []
  for (let w = 0; w < 53; w++) {
    const col: { date: string; count: number }[] = []
    for (let d = 0; d < 7; d++) {
      const idx = w * 7 + d
      if (idx < data.length) col.push(data[idx])
    }
    if (col.length) weeks.push(col)
  }
  const level = (c: number) => (c === 0 ? 0 : c <= 2 ? 1 : c <= 4 ? 2 : c <= 6 ? 3 : c <= 8 ? 4 : 5)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return (
    <div className="relative overflow-x-auto scrollbar-thin">
      <div className="inline-flex flex-col gap-1 min-w-max">
        <div className="flex gap-1 pl-7 text-[10px] text-muted-foreground">
          {months.map((m, i) => <span key={i} className="w-10">{m}</span>)}
        </div>
        <div className="flex gap-1">
          <div className="flex flex-col gap-1 text-[10px] text-muted-foreground pr-1 justify-around">
            <span>Mon</span><span>Wed</span><span>Fri</span>
          </div>
          {weeks.map((col, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {col.map((cell) => (
                <div
                  key={cell.date}
                  className={`h-3 w-3 rounded-sm ${HEATMAP_LEVELS[level(cell.count)]} hover:ring-1 hover:ring-primary cursor-pointer transition-all`}
                  onMouseEnter={() => setHover(cell)}
                  onMouseLeave={() => setHover(null)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      {hover && (
        <div className="absolute top-0 right-0 bg-popover border rounded-lg px-3 py-2 text-xs shadow-lg pointer-events-none">
          <div className="font-semibold">{hover.count} contributions</div>
          <div className="text-muted-foreground">{hover.date}</div>
        </div>
      )}
      <div className="mt-3 flex items-center gap-2 text-[10px] text-muted-foreground">
        <span>Less</span>
        {HEATMAP_LEVELS.map((l, i) => <div key={i} className={`h-3 w-3 rounded-sm ${l}`} />)}
        <span>More</span>
      </div>
    </div>
  )
}

export function AnalyticsView() {
  const { data, loading } = useFetch<AnalyticsData>('/api/analytics')
  const [range, setRange] = React.useState('1y')

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="h-10 w-48 animate-shimmer rounded" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-28 animate-shimmer rounded-xl" />)}
        </div>
        <div className="h-64 animate-shimmer rounded-xl" />
      </div>
    )
  }

  const m = data.metrics
  const metrics = [
    { label: 'Total Commits', value: m?.commits ?? 0, change: 12, up: true, spark: [40, 55, 48, 62, 70, 68, 82, 90, 95], icon: GitCommit },
    { label: 'Pull Requests', value: m?.pendingReviews ?? 0, change: 8, up: true, spark: [20, 28, 32, 35, 40, 45, 50, 55, 60], icon: GitPullRequest },
    { label: 'Reviews', value: m?.reviews ?? 0, change: 15, up: true, spark: [60, 70, 65, 80, 90, 100, 110, 125, 135], icon: Eye },
    { label: 'Active Days', value: m?.activeDays ?? 0, suffix: `/${m?.totalDays ?? 60}`, change: 5, up: true, spark: [30, 35, 38, 40, 42, 44, 45, 46, 47], icon: CalIcon },
  ]

  const totalContrib = data.heatmap.reduce((s, c) => s + c.count, 0)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
          <span>Home</span><span>/</span><span className="text-foreground">Analytics</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Analytics</h1>
            <p className="mt-2 text-muted-foreground max-w-2xl">
              A complete view of activity, contributions, and project health across the platform.
            </p>
          </div>
          <div className="flex gap-2">
            <Tabs value={range} onValueChange={setRange}>
              <TabsList>
                <TabsTrigger value="7d">7d</TabsTrigger>
                <TabsTrigger value="30d">30d</TabsTrigger>
                <TabsTrigger value="90d">90d</TabsTrigger>
                <TabsTrigger value="1y">1y</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button variant="outline" size="sm" onClick={() => toast.success('Exported as PNG')}><Download className="h-3.5 w-3.5 mr-1" /> PNG</Button>
            <Button variant="outline" size="sm" onClick={() => toast.success('Exported as CSV')}><FileText className="h-3.5 w-3.5 mr-1" /> CSV</Button>
          </div>
        </div>
      </motion.div>

      {/* Metric cards */}
      <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
          >
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary grid place-items-center">
                    <m.icon className="h-4 w-4" />
                  </div>
                  <Badge variant="secondary" className={m.up ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}>
                    {m.up ? <TrendingUp className="h-3 w-3 mr-0.5" /> : <TrendingDown className="h-3 w-3 mr-0.5" />}
                    {m.change}%
                  </Badge>
                </div>
                <div className="flex items-end gap-2">
                  <AnimatedCounter value={m.value} suffix={m.suffix || ''} className="text-2xl font-bold" />
                  <Sparkline data={m.spark} className="text-primary mb-1.5" width={56} height={20} />
                </div>
                <div className="text-xs text-muted-foreground mt-1">{m.label}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Heatmap */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="mt-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> Activity heatmap</CardTitle>
                <CardDescription className="mt-1">
                  <AnimatedCounter value={totalContrib} className="font-semibold text-foreground" /> contributions in the last year
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Heatmap data={data.heatmap} />
          </CardContent>
        </Card>
      </motion.div>

      {/* Submission trend + Status distribution */}
      <div className="mt-6 grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Submission trend</CardTitle>
            <CardDescription>Monthly submissions vs approvals over the past year</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={data.monthly}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--chart-2)" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="submissions" stroke="var(--chart-1)" strokeWidth={2} fill="url(#g1)" animationDuration={800} />
                <Area type="monotone" dataKey="approvals" stroke="var(--chart-2)" strokeWidth={2} fill="url(#g2)" animationDuration={800} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Project status</CardTitle>
            <CardDescription>Distribution across all projects</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={data.statusDist}
                  cx="50%" cy="50%"
                  innerRadius={60} outerRadius={90}
                  paddingAngle={2} dataKey="value"
                  animationDuration={800}
                >
                  {data.statusDist.map((_, i) => <Cell key={i} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5 mt-2">
              {data.statusDist.map((s, i) => (
                <div key={s.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: STATUS_COLORS[i] }} />
                    {s.name.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}
                  </span>
                  <span className="font-medium">{s.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Weekly activity + Department distribution */}
      <div className="mt-6 grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Weekly activity</CardTitle>
            <CardDescription>Commits, reviews, and submissions per week</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.weekly}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="week" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--muted)', opacity: 0.4 }} />
                <Bar dataKey="commits" fill="var(--chart-1)" radius={[4, 4, 0, 0]} animationDuration={800} />
                <Bar dataKey="reviews" fill="var(--chart-2)" radius={[4, 4, 0, 0]} animationDuration={800} />
                <Bar dataKey="submissions" fill="var(--chart-3)" radius={[4, 4, 0, 0]} animationDuration={800} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By department</CardTitle>
            <CardDescription>Students per department</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.deptDist} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" stroke="var(--muted-foreground)" fontSize={10} width={100} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--muted)', opacity: 0.4 }} />
                <Bar dataKey="students" fill="var(--chart-1)" radius={[0, 4, 4, 0]} animationDuration={800} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Progress timeline + Donut stats */}
      <div className="mt-6 grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Project lifecycle progress</CardTitle>
            <CardDescription>Average completion across project phases</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { phase: 'Proposal Submitted', value: 100 },
              { phase: 'Proposal Approved', value: 95 },
              { phase: 'Midpoint Review', value: 78 },
              { phase: 'Final Report', value: 52 },
              { phase: 'Defense Scheduled', value: 30 },
              { phase: 'Project Completed', value: 18 },
            ].map((p, i) => (
              <motion.div
                key={p.phase}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium">{p.phase}</span>
                  <span className="text-muted-foreground">{p.value}%</span>
                </div>
                <Progress value={p.value} className="h-2" />
              </motion.div>
            ))}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-4">
          {[
            { label: 'Completion Rate', value: 87, color: 'var(--chart-1)' },
            { label: 'On-time Delivery', value: 92, color: 'var(--chart-2)' },
            { label: 'Review Turnaround', value: 76, color: 'var(--chart-3)' },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.06 }}>
              <Card>
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="relative h-16 w-16">
                    <svg width="64" height="64" className="-rotate-90">
                      <circle cx="32" cy="32" r="26" fill="none" stroke="var(--muted)" strokeWidth="6" opacity="0.2" />
                      <circle
                        cx="32" cy="32" r="26" fill="none" stroke={s.color} strokeWidth="6" strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 26}
                        strokeDashoffset={2 * Math.PI * 26 * (1 - s.value / 100)}
                        style={{ transition: 'stroke-dashoffset 1s ease' }}
                      />
                    </svg>
                    <span className="absolute inset-0 grid place-items-center text-xs font-bold">{s.value}%</span>
                  </div>
                  <div>
                    <div className="text-sm font-medium">{s.label}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <ArrowUpRight className="h-3 w-3 text-success" /> +{Math.floor(Math.random() * 8 + 2)}% this month
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="h-8" />
    </div>
  )
}
