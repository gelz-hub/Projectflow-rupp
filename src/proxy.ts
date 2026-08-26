import { NextRequest, NextResponse } from 'next/server'
import { verifySessionToken, SESSION_COOKIE } from '@/lib/session'

// Routes that must remain reachable without a session (login itself, and the
// one-off dev seed script). Everything else under /api is either public-GET
// (browsing) or a protected mutation.
const PUBLIC_PREFIXES = ['/api/auth/', '/api/seed']

export const config = {
  matcher: ['/api/:path*'],
}

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  const isPublicPrefix = PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))

  const token = req.cookies.get(SESSION_COOKIE)?.value
  const session = token ? await verifySessionToken(token) : null

  // Real, server-verified identity — replaces the old unverified client-supplied
  // x-user-id header. Attached whenever a valid session exists, on every request
  // (including GETs), so route handlers can trust these headers over anything
  // the client sent directly.
  const requestHeaders = new Headers(req.headers)
  requestHeaders.delete('x-user-id')
  requestHeaders.delete('x-user-role')
  if (session) {
    requestHeaders.set('x-user-id', session.sub)
    requestHeaders.set('x-user-role', session.role)
  }

  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)
  if (isMutation && !isPublicPrefix && !session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  return NextResponse.next({ request: { headers: requestHeaders } })
}
