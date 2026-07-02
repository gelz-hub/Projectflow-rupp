'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Sparkles, ArrowRight, GraduationCap, Users, ShieldCheck, Eye, EyeOff,
  Loader2, AlertCircle, CheckCircle2, Sun, Moon, Monitor,
} from 'lucide-react'
import { useAppStore, type Role, type AuthUser } from '@/lib/store'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'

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
    email: 'student@rupp.edu.kh',
    password: 'student123',
    color: 'bg-info/15 text-info',
    features: ['View your projects & deadlines', 'Browse news & events', 'Track your analytics', 'Join meetings & comment'],
  },
  {
    id: 'SUPERVISOR',
    title: 'Supervisor',
    subtitle: 'For lecturers & supervisors',
    icon: Users,
    email: 'supervisor@rupp.edu.kh',
    password: 'supervisor123',
    color: 'bg-accent/15 text-accent-foreground',
    features: ['Supervise student projects', 'Approve weekly reports', 'Schedule defenses', 'Manage your research group'],
  },
  {
    id: 'ADMIN',
    title: 'Administrator',
    subtitle: 'For RUPP IT office',
    icon: ShieldCheck,
    email: 'admin@rupp.edu.kh',
    password: 'admin123',
    color: 'bg-destructive/15 text-destructive',
    features: ['Manage all users & faculties', 'Moderate content', 'Campus-wide analytics', 'Platform settings'],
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
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg liquid-glass">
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

export function LoginView() {
  const { login, navigate } = useAppStore()
  const [selectedRole, setSelectedRole] = React.useState<Role>('STUDENT')
  const [email, setEmail] = React.useState(ROLE_OPTIONS[0].email)
  const [password, setPassword] = React.useState(ROLE_OPTIONS[0].password)
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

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
        body: JSON.stringify({ email, password }),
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

  const fillDemo = (r: RoleOption) => {
    pickRole(r)
    toast.success(`Demo ${r.title} credentials filled`)
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top nav */}
      <header className="px-3 sm:px-4 pt-3">
        <div className="max-w-7xl mx-auto rounded-2xl liquid-glass">
          <div className="h-14 flex items-center gap-2 px-3 sm:px-4">
            <button onClick={() => navigate('landing')} className="flex items-center gap-2 min-w-0 shrink-0">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-sm shrink-0">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="leading-tight text-left min-w-0">
                <div className="font-bold text-sm tracking-tight truncate">RUPP ProjectFlow</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider truncate hidden min-[400px]:block">Royal University of Phnom Penh</div>
              </div>
            </button>
            <div className="ml-auto flex items-center gap-1.5 shrink-0">
              <ThemeToggle />
              <Button variant="ghost" size="sm" onClick={() => navigate('landing')} className="hidden sm:inline-flex shrink-0">
                Back to home
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 grid lg:grid-cols-2">
        {/* Left: hero image / branding */}
        <div className="relative hidden lg:block overflow-hidden">
          <img
            src={img('1517245386807-bb43f82c33c4', 1200, 1400)}
            alt="RUPP Campus"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-primary/80 via-primary/40 to-accent/30" />
          <div className="absolute inset-0 flex flex-col justify-end p-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-white max-w-md"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur px-3 py-1 text-xs font-medium mb-4">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                One platform for all 8 RUPP faculties
              </div>
              <h2 className="text-4xl font-bold leading-tight mb-3">
                Welcome back to RUPP ProjectFlow.
              </h2>
              <p className="text-white/80 text-lg leading-relaxed">
                Sign in with your RUPP account to access your dashboard, projects, news, and analytics.
              </p>
              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-white/10 backdrop-blur p-3">
                  <div className="text-2xl font-bold">12,400+</div>
                  <div className="text-[11px] text-white/70 uppercase tracking-wider">Students</div>
                </div>
                <div className="rounded-xl bg-white/10 backdrop-blur p-3">
                  <div className="text-2xl font-bold">860+</div>
                  <div className="text-[11px] text-white/70 uppercase tracking-wider">Projects</div>
                </div>
                <div className="rounded-xl bg-white/10 backdrop-blur p-3">
                  <div className="text-2xl font-bold">8</div>
                  <div className="text-[11px] text-white/70 uppercase tracking-wider">Faculties</div>
                </div>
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
              <h1 className="text-3xl font-bold tracking-tight">Sign in to your account</h1>
              <p className="mt-2 text-muted-foreground">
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
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-border hover:border-primary/40 hover:bg-muted/40')
                    }
                  >
                    <r.icon className={'h-5 w-5 mb-1.5 ' + (active ? 'text-primary' : 'text-muted-foreground')} />
                    <div className="font-semibold text-sm leading-tight">{r.title}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{r.subtitle}</div>
                    {active && (
                      <CheckCircle2 className="absolute top-2 right-2 h-3.5 w-3.5 text-primary" />
                    )}
                  </button>
                )
              })}
            </div>

            {/* Selected role features */}
            <Card className="liquid-glass mb-6">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Badge className={ROLE_OPTIONS.find((r) => r.id === selectedRole)!.color}>
                    {ROLE_OPTIONS.find((r) => r.id === selectedRole)!.title} access
                  </Badge>
                </div>
                <ul className="space-y-1.5">
                  {ROLE_OPTIONS.find((r) => r.id === selectedRole)!.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <CheckCircle2 className="h-3 w-3 text-success mt-0.5 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Login form */}
            <form onSubmit={submit} className="space-y-4">
              <div>
                <Label htmlFor="email">Email address</Label>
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
                <Label htmlFor="password">Password</Label>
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full h-11 bg-primary text-primary-foreground" disabled={loading}>
                {loading ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Signing in…</>
                ) : (
                  <>Sign in as {ROLE_OPTIONS.find((r) => r.id === selectedRole)!.title} <ArrowRight className="h-4 w-4 ml-2" /></>
                )}
              </Button>
            </form>

            {/* Demo accounts helper */}
            <div className="mt-6 p-4 rounded-xl border border-dashed border-border bg-muted/30">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                Demo accounts — click to fill
              </div>
              <div className="grid grid-cols-3 gap-2">
                {ROLE_OPTIONS.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => fillDemo(r)}
                    type="button"
                    className="text-left p-2 rounded-lg hover:bg-background transition-colors"
                  >
                    <div className="text-xs font-medium">{r.title}</div>
                    <div className="text-[10px] text-muted-foreground truncate">{r.email}</div>
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              By signing in you agree to the RUPP IT acceptable use policy. ·
              <button onClick={() => navigate('faq')} className="ml-1 text-primary hover:underline">
                Need help?
              </button>
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  )
}
