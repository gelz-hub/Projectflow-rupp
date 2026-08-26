'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles, ArrowRight, GraduationCap, Users, ShieldCheck, Eye, EyeOff,
  Loader2, AlertCircle, CheckCircle2, Sun, Moon, Monitor,
} from 'lucide-react'
import { useAppStore, type Role, type AuthUser } from '@/lib/store'
import { useTheme } from 'next-themes'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

const img = (q: string, w = 1200, h = 800) =>
  `https://images.unsplash.com/photo-${q}?auto=format&fit=crop&w=${w}&h=${h}&q=80`

interface RoleOption {
  id: Role
  title: string
  subtitle: string
  icon: typeof GraduationCap
  email: string
  password: string
  features: string[]
  color: string
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    id: 'STUDENT',
    title: 'Student',
    subtitle: 'For RUPP students',
    icon: GraduationCap,
    email: 'ite24001@rupp.edu.kh',
    password: 'student24001',
    color: 'text-[#10B981]',
    features: ['View your projects & deadlines', 'Browse news & events', 'Track your analytics', 'Join meetings & comment'],
  },
  {
    id: 'SUPERVISOR',
    title: 'Supervisor',
    subtitle: 'For lecturers',
    icon: Users,
    email: 'sok.dara@rupp.edu.kh',
    password: 'supervisor001',
    color: 'text-[#F59E0B]',
    features: ['Supervise student projects', 'Approve weekly reports', 'Schedule defenses', 'Manage your research group'],
  },
  {
    id: 'ADMIN',
    title: 'Administrator',
    subtitle: 'For IT office',
    icon: ShieldCheck,
    email: 'admin@projectflow.edu',
    password: 'admin123',
    color: 'text-[#EF4444]',
    features: ['Manage all users & faculties', 'Assign supervisors & review proposals', 'Moderate content', 'Campus-wide analytics & platform settings'],
  },
]

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])
  if (!mounted) return <div className="h-9 w-9" />
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="h-9 w-9 grid place-items-center rounded-lg saas-text-2 hover:saas-text hover:bg-[var(--saas-border)]/30 transition-colors">
          {theme === 'dark' ? <Moon className="h-4 w-4" /> : theme === 'system' ? <Monitor className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme('light')}><Sun className="h-4 w-4 mr-2" /> Light</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')}><Moon className="h-4 w-4 mr-2" /> Dark</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')}><Monitor className="h-4 w-4 mr-2" /> System</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function LoginView() {
  const { login, navigate } = useAppStore()
  const [selectedRole, setSelectedRole] = React.useState<Role>('STUDENT')
  const [email, setEmail] = React.useState(ROLE_OPTIONS[0].email)
  const [password, setPassword] = React.useState(ROLE_OPTIONS[0].password)
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [rememberMe, setRememberMe] = React.useState(false)
  const [forgotOpen, setForgotOpen] = React.useState(false)
  const [forgotEmail, setForgotEmail] = React.useState('')
  const [forgotLoading, setForgotLoading] = React.useState(false)

  const pickRole = (r: RoleOption) => {
    setSelectedRole(r.id)
    setEmail(r.email)
    setPassword(r.password)
    setError(null)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Login failed')
        setLoading(false)
        return
      }
      toast.success(`Welcome back, ${data.user.name}!`)
      login(data.user as AuthUser)
    } catch {
      setError('Network error. Please try again.')
      setLoading(false)
    }
  }

  const submitForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setForgotLoading(true)
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Something went wrong')
        return
      }
      toast.success(data.message)
      setForgotOpen(false)
      setForgotEmail('')
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setForgotLoading(false)
    }
  }

  const fillDemo = (r: RoleOption) => {
    pickRole(r)
    toast.success(`Demo ${r.title} credentials filled`)
  }

  return (
    <div className="saas-bg min-h-screen flex flex-col" style={{ fontFamily: 'var(--font-inter)' }}>
      {/* Solid nav */}
      <header className="saas-nav sticky top-0 z-40">
        <div className="max-w-6xl mx-auto h-16 flex items-center gap-3 px-4 sm:px-6">
          <button onClick={() => navigate('landing')} className="flex items-center gap-2.5 shrink-0">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-[#10B981] to-[#F59E0B] shrink-0">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div className="leading-tight min-w-0">
              <div className="font-bold text-sm tracking-tight saas-text truncate">ProjectFlow</div>
              <div className="text-[10px] saas-text-2 truncate">Royal University of Phnom Penh</div>
            </div>
          </button>
          <div className="ml-auto flex items-center gap-1.5 shrink-0">
            <ThemeToggle />
            <button onClick={() => navigate('landing')} className="text-sm saas-text-2 hover:saas-text px-3 py-2 transition-colors hidden sm:block">
              Back to home
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 grid lg:grid-cols-2">
        {/* Left: branding panel */}
        <div className="relative hidden lg:flex overflow-hidden">
          <img
            src={img('1517245386807-bb43f82c33c4', 1200, 1400)}
            alt="RUPP Campus"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(11,15,20,0.85), rgba(16,185,129,0.3) 50%, rgba(245,158,11,0.2))' }} />
          <div className="absolute inset-0 flex flex-col justify-end p-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-white max-w-md"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1 text-xs font-medium mb-4" style={{ background: 'rgba(255,255,255,0.08)' }}>
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
                Manage. Collaborate. Graduate.
              </div>
              <h2 className="text-4xl font-bold leading-tight mb-3" style={{ letterSpacing: '-0.02em' }}>
                Welcome back to ProjectFlow.
              </h2>
              <p className="text-white/70 text-lg leading-relaxed">
                Sign in with your RUPP account to access your dashboard, projects, news, and analytics.
              </p>
              <div className="mt-8 grid grid-cols-3 gap-3 text-center">
                {[
                  { value: '12,400+', label: 'Students' },
                  { value: '860+', label: 'Projects' },
                  { value: '8', label: 'Faculties' },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl border border-white/10 p-3" style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <div className="text-2xl font-bold">{s.value}</div>
                    <div className="text-[11px] text-white/60 uppercase tracking-wider">{s.label}</div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Right: login form */}
        <div className="flex items-center justify-center p-6 sm:p-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full max-w-md"
          >
            <div className="mb-8">
              <h1 className="text-3xl font-bold tracking-tight saas-text" style={{ fontFamily: 'var(--font-inter)', letterSpacing: '-0.02em' }}>
                Sign in to your account
              </h1>
              <p className="mt-2 saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}>
                Choose your role and enter your RUPP credentials to continue.
              </p>
            </div>

            {/* Role picker */}
            <div className="grid grid-cols-3 gap-2 mb-6">
              {ROLE_OPTIONS.map((r) => {
                const active = selectedRole === r.id
                return (
                  <button
                    key={r.id}
                    onClick={() => pickRole(r)}
                    type="button"
                    className={
                      'relative p-3 rounded-xl border-2 transition-all text-left ' +
                      (active
                        ? 'border-[#10B981] bg-[color-mix(in_srgb,#10B981_5%,transparent)] shadow-sm'
                        : 'border-[var(--saas-border)] hover:border-[#10B981]/40 hover:bg-[var(--saas-border)]/20')
                    }
                    style={{ fontFamily: 'var(--font-inter)' }}
                  >
                    <r.icon className={'h-5 w-5 mb-1.5 ' + (active ? 'text-[#10B981]' : 'saas-text-2')} />
                    <div className="font-semibold text-sm leading-tight saas-text">{r.title}</div>
                    <div className="text-[10px] saas-text-2 mt-0.5 leading-tight">{r.subtitle}</div>
                    {active && <CheckCircle2 className="absolute top-2 right-2 h-3.5 w-3.5 text-[#10B981]" />}
                  </button>
                )
              })}
            </div>

            {/* Selected role features */}
            <div className="saas-card p-4 mb-6">
              <div className="flex items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium" style={{ background: 'color-mix(in srgb, var(--saas-emerald) 10%, transparent)', color: 'var(--saas-emerald)' }}>
                  {ROLE_OPTIONS.find((r) => r.id === selectedRole)!.title} access
                </span>
              </div>
              <ul className="space-y-1.5">
                {ROLE_OPTIONS.find((r) => r.id === selectedRole)!.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}>
                    <CheckCircle2 className="h-3 w-3 text-[#22C55E] mt-0.5 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            {/* Login form */}
            <form onSubmit={submit} className="space-y-4">
              <div>
                <Label htmlFor="email" className="saas-text" style={{ fontFamily: 'var(--font-inter)' }}>Email address</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@rupp.edu.kh"
                  className="mt-1.5"
                  required
                  autoComplete="email"
                />
              </div>
              <div>
                <Label htmlFor="password" className="saas-text" style={{ fontFamily: 'var(--font-inter)' }}>Password</Label>
                <div className="relative mt-1.5">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="pr-10"
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 saas-text-2 hover:saas-text"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 saas-text-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="size-4 rounded"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => { setForgotEmail(email); setForgotOpen(true) }}
                  className="saas-text-2 hover:saas-text underline underline-offset-2"
                >
                  Forgot password?
                </button>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-lg text-sm" style={{ background: 'color-mix(in srgb, #EF4444 8%, transparent)', color: '#EF4444' }}>
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-saas-primary w-full h-11 flex items-center justify-center gap-2"
                style={{ fontFamily: 'var(--font-inter)' }}
              >
                {loading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</>
                ) : (
                  <>Sign in as {ROLE_OPTIONS.find((r) => r.id === selectedRole)!.title} <ArrowRight className="h-4 w-4 btn-arrow" /></>
                )}
              </button>
            </form>

            {/* Demo accounts helper */}
            <div className="mt-6 p-4 rounded-xl border border-dashed border-[var(--saas-border)]" style={{ background: 'color-mix(in srgb, var(--saas-emerald) 3%, transparent)' }}>
              <div className="text-xs font-semibold uppercase tracking-wider saas-text-2 mb-2" style={{ fontFamily: 'var(--font-inter)' }}>
                Demo accounts — click to fill
              </div>
              <div className="grid grid-cols-3 gap-2">
                {ROLE_OPTIONS.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => fillDemo(r)}
                    type="button"
                    className="text-left p-2 rounded-lg hover:bg-[var(--saas-card)] transition-colors"
                    style={{ fontFamily: 'var(--font-inter)' }}
                  >
                    <div className="text-xs font-medium saas-text">{r.title}</div>
                    <div className="text-[10px] saas-text-2 truncate">{r.email}</div>
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-6 text-center text-xs saas-text-2" style={{ fontFamily: 'var(--font-inter)' }}>
              By signing in you agree to the RUPP IT acceptable use policy. ·
              <button onClick={() => navigate('faq')} className="ml-1 saas-text-emerald hover:underline">
                Need help?
              </button>
            </p>
          </motion.div>
        </div>
      </main>

      <Dialog open={forgotOpen} onOpenChange={(v) => !forgotLoading && setForgotOpen(v)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Reset your password</DialogTitle>
            <DialogDescription>
              Enter your RUPP email address. This is a placeholder flow — no email backend exists yet, so contact the IT office to actually reset a password today.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitForgotPassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">Email address</Label>
              <Input
                id="forgot-email"
                type="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="you@rupp.edu.kh"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setForgotOpen(false)} disabled={forgotLoading}>
                Cancel
              </Button>
              <Button type="submit" disabled={forgotLoading}>
                {forgotLoading ? <><Loader2 className="size-4 animate-spin" /> Sending…</> : 'Send reset instructions'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
