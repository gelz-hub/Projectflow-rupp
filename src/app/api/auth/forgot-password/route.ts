import { NextRequest, NextResponse } from 'next/server'

/**
 * Placeholder endpoint — no email/SMTP backend exists in this project yet.
 * Always returns a generic success message (never reveals whether the email
 * exists) so the frontend has a real request to call, but no email is sent.
 * See docs/KNOWN_ISSUES.md.
 */
export async function POST(req: NextRequest) {
  const { email } = await req.json().catch(() => ({}))
  if (!email || typeof email !== 'string' || !email.trim()) {
    return NextResponse.json({ error: 'Email is required' }, { status: 400 })
  }
  return NextResponse.json({
    ok: true,
    message: 'If an account exists for that email, password reset instructions would be sent. This is a placeholder — contact the IT office to reset your password today.',
  })
}
