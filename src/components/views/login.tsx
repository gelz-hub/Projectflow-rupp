'use client'

import * as React from 'react'
import { Loader2 } from 'lucide-react'
import { useAppStore, type Role, type AuthUser } from '@/lib/store'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { Lettering, Logo } from '@/components/blocks'
import { toast } from 'sonner'

interface DemoAccount {
  id: Role
  title: string
  email: string
  password: string
}

// Only on a developer's computer. The build puts false here for a live site,
// so these passwords are left out of what browsers download.
const DEMO_ACCOUNTS: DemoAccount[] = process.env.NODE_ENV !== 'development' ? [] : [
  {
    id: 'STUDENT',
    title: 'Student',
    email: 'ite24001@rupp.edu.kh',
    password: 'student24001',
  },
  {
    id: 'SUPERVISOR',
    title: 'Supervisor',
    email: 'sok.dara@rupp.edu.kh',
    password: 'supervisor001',
  },
  {
    id: 'ADMIN',
    title: 'Administrator',
    email: 'admin@projectflow.edu',
    password: 'admin123',
  },
]

export function LoginView() {
  const { login, navigate } = useAppStore()
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [rememberMe, setRememberMe] = React.useState(false)
  const [forgotOpen, setForgotOpen] = React.useState(false)
  const [forgotEmail, setForgotEmail] = React.useState('')
  const [forgotLoading, setForgotLoading] = React.useState(false)

  const fillDemo = (account: DemoAccount) => {
    setEmail(account.email)
    setPassword(account.password)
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

  const brand = (
    <button onClick={() => navigate('landing')} className="flex min-h-11 w-fit items-center gap-3" aria-label="ProjectFlow, home">
      <Logo className="w-20 lg:w-[110px]" />
      <span className="display text-[17px] leading-[1.2] lg:text-[20px]">ProjectFlow</span>
    </button>
  )

  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      <div className="border-b-3 border-foreground bg-accent px-5 py-2.5 text-accent-foreground lg:hidden">{brand}</div>
      <aside className="sticky top-0 hidden h-screen w-[640px] max-w-[45vw] shrink-0 flex-col justify-between border-r-6 border-foreground bg-accent p-14 text-accent-foreground lg:flex">
        {brand}
        <div className="flex flex-col gap-8">
          <Lettering word="PROJECTFLOW" as="div" />
          <p className="display-m">Your next deadline is waiting inside.</p>
        </div>
        <p>Royal University of Phnom Penh</p>
      </aside>

      <main className="flex flex-1 flex-col lg:items-center lg:justify-center lg:p-14">
        <div className="w-full lg:max-w-[480px]">
          <div className="flex flex-col gap-4 bg-accent px-5 py-6 text-accent-foreground lg:bg-transparent lg:p-0">
            <h1 className="display-l">Sign in</h1>
            <p className="body-l">Use your RUPP account.</p>
          </div>

          <div className="flex flex-col gap-5 px-5 py-6 lg:gap-6 lg:px-0">
            <form onSubmit={submit} className="flex flex-col gap-5 lg:gap-6">
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-pressed={showPassword}
                    className="-my-3 min-h-11 px-1 text-[15px] font-bold underline underline-offset-[3px]"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  aria-invalid={!!error}
                  aria-describedby={error ? 'sign-in-error' : undefined}
                />
                {error && <p id="sign-in-error" role="alert" className="text-[15px] font-bold">{error}</p>}
              </div>
              <Label className="min-h-11 w-fit cursor-pointer text-[17px] font-normal">
                <Checkbox checked={rememberMe} onCheckedChange={(v) => setRememberMe(v === true)} />
                Remember me
              </Label>
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? <><Loader2 className="animate-spin" /> Signing in</> : 'Sign in'}
              </Button>
            </form>

            <div className="flex flex-wrap justify-between gap-x-6">
              <button className="link min-h-11" onClick={() => { setForgotEmail(email); setForgotOpen(true) }}>Forgot password</button>
              <button className="link min-h-11" onClick={() => navigate('landing')}>Back to home</button>
            </div>

            {DEMO_ACCOUNTS.length > 0 && (
              <div className="flex flex-col gap-3 border-t-3 border-foreground pt-5">
                <p className="text-[15px] font-bold">Demo accounts. Pick one to fill in the form.</p>
                <div className="flex flex-wrap gap-3">
                  {DEMO_ACCOUNTS.map((a) => (
                    <Button key={a.id} type="button" variant="outline" size="sm" onClick={() => fillDemo(a)}>{a.title}</Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Dialog open={forgotOpen} onOpenChange={(v) => !forgotLoading && setForgotOpen(v)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Reset your password</DialogTitle>
            <DialogDescription>
              Enter your RUPP email address. Reset emails are not switched on yet, so please contact the IT office to change your password today.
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
