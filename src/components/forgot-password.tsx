'use client'

import * as React from 'react'
import { Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

const PAUSE_SECONDS = 60

type Problem = { text: string; field?: string }

async function post(url: string, body: object): Promise<Problem | null> {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (res.ok) return null
    const json = await res.json().catch(() => ({}))
    return { text: json?.error || 'That did not work. Please try again.', field: json?.field }
  } catch {
    return { text: 'Network error. Please try again.' }
  }
}

/** The two steps after "Forgot password" on the sign-in page: ask for a code, then choose a new password with it. */
export function ForgotPassword({ startEmail, onBack, onDone }: { startEmail: string; onBack: () => void; onDone: (email: string) => void }) {
  const [email, setEmail] = React.useState(startEmail)
  const [asked, setAsked] = React.useState(false)
  const [code, setCode] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [problem, setProblem] = React.useState<Problem | null>(null)
  const [wait, setWait] = React.useState(0)

  React.useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  async function run(url: string, body: object, then: () => void) {
    setBusy(true)
    setProblem(null)
    const failed = await post(url, body)
    setBusy(false)
    if (failed) setProblem(failed)
    else then()
  }

  const sendCode = () =>
    run('/api/auth/forgot-password', { email }, () => {
      setAsked(true)
      setCode('')
      setWait(PAUSE_SECONDS)
    })

  const errorFor = (field?: string) =>
    problem && problem.field === field ? <p id={`forgot-error-${field ?? 'form'}`} role="alert" className="text-[15px] font-bold">{problem.text}</p> : null

  return (
    <>
      <div className="flex flex-col gap-4 bg-accent px-5 py-6 text-accent-foreground lg:bg-transparent lg:p-0">
        <h1 className="display-l">{asked ? 'Check Telegram' : 'Forgot password'}</h1>
        <p className="body-l [overflow-wrap:anywhere]">
          {asked
            ? <>If <strong>{email.trim()}</strong> has Telegram connected, a code arrives there in a moment. It works for 10 minutes.</>
            : 'We send a code to your Telegram. With it you choose a new password.'}
        </p>
      </div>

      <div className="flex flex-col gap-5 px-5 py-6 lg:gap-6 lg:px-0">
        {!asked ? (
          <form onSubmit={(e) => { e.preventDefault(); void sendCode() }} className="flex flex-col gap-5 lg:gap-6">
            <div className="flex flex-col gap-2">
              <Label htmlFor="forgot-email">Email</Label>
              <Input id="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus autoComplete="email" />
              {errorFor()}
            </div>
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? <><Loader2 className="animate-spin" /> Sending</> : 'Send code'}
            </Button>
          </form>
        ) : (
          <form
            onSubmit={(e) => { e.preventDefault(); void run('/api/auth/reset-password', { email, code, password }, () => onDone(email.trim())) }}
            className="flex flex-col gap-5 lg:gap-6"
          >
            {/* Tells a password manager whose new password this is. */}
            <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
            <div className="flex flex-col gap-2">
              <Label htmlFor="forgot-code">Code</Label>
              <Input
                id="forgot-code" inputMode="numeric" autoComplete="one-time-code" placeholder="1234 5678" maxLength={12}
                value={code} onChange={(e) => setCode(e.target.value)} required autoFocus
                aria-invalid={problem?.field === 'code'} aria-describedby={problem?.field === 'code' ? 'forgot-error-code' : undefined}
              />
              {errorFor('code')}
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="forgot-password">New password</Label>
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
                id="forgot-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={6} maxLength={200}
                value={password} onChange={(e) => setPassword(e.target.value)} required
                aria-invalid={problem?.field === 'password'} aria-describedby={problem?.field === 'password' ? 'forgot-error-password' : 'forgot-password-hint'}
              />
              {errorFor('password') ?? <p id="forgot-password-hint" className="text-[15px]">At least 6 letters or numbers.</p>}
            </div>
            {errorFor()}
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? <><Loader2 className="animate-spin" /> One moment</> : 'Change password'}
            </Button>
          </form>
        )}

        <div className="flex flex-wrap justify-between gap-x-6">
          {asked && (
            <button className="link min-h-11 disabled:no-underline" disabled={busy || wait > 0} onClick={() => void sendCode()}>
              {wait > 0 ? `New code in ${wait} s` : 'Send a new code'}
            </button>
          )}
          <button className="link min-h-11" onClick={onBack}>Back to sign in</button>
        </div>

        <div className="border-t-3 border-foreground pt-5">
          <p className="text-[15px]"><strong>{asked ? 'No code?' : 'No Telegram connected?'}</strong> Ask the admin for a new password.</p>
        </div>
      </div>
    </>
  )
}
