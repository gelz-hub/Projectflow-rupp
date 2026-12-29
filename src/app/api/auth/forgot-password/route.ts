import { NextRequest, NextResponse, after } from 'next/server'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { sendResetCode } from '@/lib/password-reset'
import { telegramReady } from '@/lib/telegram'

/**
 * POST /api/auth/forgot-password: asks for a code in Telegram. The answer is the
 * same, and equally fast, whether or not the account exists or has Telegram.
 */
export async function POST(req: NextRequest) {
  const limit = rateLimit(`forgot-password:${clientIp(req)}`, 10, 60_000)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many tries. Wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }
  const { email } = (await req.json().catch(() => null)) ?? {}
  if (typeof email !== 'string' || !email.trim()) return NextResponse.json({ error: 'Write your email address' }, { status: 400 })
  if (!telegramReady()) return NextResponse.json({ error: 'Codes are not set up yet. Ask the admin for a new password.' }, { status: 503 })

  after(() => sendResetCode(email.toLowerCase().trim()).catch((err) => console.error('[password reset] sending failed:', err)))
  return NextResponse.json({ ok: true })
}
