import { NextRequest, NextResponse } from 'next/server'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { resetPassword } from '@/lib/password-reset'

/** POST /api/auth/reset-password: a new password, with the code from Telegram. It ends every sign-in of this person. */
export async function POST(req: NextRequest) {
  const limit = rateLimit(`reset-password:${clientIp(req)}`, 10, 60_000)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many tries. Wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }
  const { email, code, password } = (await req.json().catch(() => null)) ?? {}
  if (typeof email !== 'string' || typeof code !== 'string' || typeof password !== 'string') {
    return NextResponse.json({ error: 'Email, code and new password are required' }, { status: 400 })
  }
  // Before the code, so a password that is too short does not cost a try.
  if (password.length < 6 || password.length > 200) {
    return NextResponse.json({ error: 'Use at least 6 letters or numbers for the password', field: 'password' }, { status: 400 })
  }
  if (!(await resetPassword(email.toLowerCase().trim(), code.replace(/\D/g, ''), password))) {
    return NextResponse.json({ error: 'This code is wrong or too old. Check it, or send a new one.', field: 'code' }, { status: 400 })
  }
  return NextResponse.json({ ok: true })
}
