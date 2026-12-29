import { NextRequest, NextResponse } from 'next/server'
import { activeRole } from '@/lib/active-user'
import { verifySessionToken, SESSION_COOKIE } from '@/lib/session'

// Routes that must remain reachable without a session (login itself, and the
// one-off dev seed script). Telegram and Vercel call the last two, and those
// routes check their own secret.
const PUBLIC_PREFIXES = ['/api/auth/', '/api/seed', '/api/telegram/webhook', '/api/cron/']

// What the public pages read. Every other address under /api needs a session,
// so a new route is private until somebody adds it here.
const PUBLIC_READS = ['/api/contents', '/api/departments', '/api/gallery', '/api/testimonials']

export const config = {
  matcher: ['/api/:path*'],
}

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  const isPublicPrefix = PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))

  const token = req.cookies.get(SESSION_COOKIE)?.value
  const session = token ? await verifySessionToken(token) : null

  const isRead = ['GET', 'HEAD', 'OPTIONS'].includes(req.method)
  const isPublicRead = isRead && PUBLIC_READS.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  // The cookie proves who somebody is. The database says whether they still have
  // an account and which role it has now, so removing a person or resetting
  // their password works at once.
  // Signing in and out, and the calls with their own secret, need neither.
  let role: Awaited<ReturnType<typeof activeRole>> = null
  if (session && !isPublicPrefix) {
    try {
      role = await activeRole(session)
    } catch (err) {
      console.error('[proxy] could not check the account:', err)
      if (!isPublicRead) return NextResponse.json({ error: 'Please try again' }, { status: 503 })
    }
  }

  // Real, server-verified identity — replaces the old unverified client-supplied
  // x-user-id header. Attached whenever a valid session exists, on every request
  // (including GETs), so route handlers can trust these headers over anything
  // the client sent directly.
  const requestHeaders = new Headers(req.headers)
  requestHeaders.delete('x-user-id')
  requestHeaders.delete('x-user-role')
  if (session && role) {
    requestHeaders.set('x-user-id', session.sub)
    requestHeaders.set('x-user-role', role)
  }

  if (!isPublicPrefix && !isPublicRead && !role) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  return NextResponse.next({ request: { headers: requestHeaders } })
}
