import { NextRequest, NextResponse } from 'next/server'
import type { Role } from '@/lib/store'

export interface ServerIdentity {
  userId: string
  role: Role
}

/**
 * Reads the caller's identity from headers set by src/middleware.ts, which
 * has already verified the session cookie server-side. These headers cannot
 * be spoofed by the client — middleware strips any client-supplied
 * x-user-id/x-user-role before re-attaching the verified values (or none).
 */
export function getServerIdentity(req: NextRequest): ServerIdentity | null {
  const userId = req.headers.get('x-user-id')
  const role = req.headers.get('x-user-role') as Role | null
  if (!userId || !role) return null
  return { userId, role }
}

/**
 * Enforces that the request carries a verified session belonging to one of
 * `allowedRoles`. Returns the identity on success, or a ready-to-return 401/403
 * NextResponse on failure — callers should `return` it directly.
 */
export function requireRole(req: NextRequest, allowedRoles: Role[]): ServerIdentity | NextResponse {
  const identity = getServerIdentity(req)
  if (!identity) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }
  if (!allowedRoles.includes(identity.role)) {
    return NextResponse.json({ error: 'You do not have permission to perform this action' }, { status: 403 })
  }
  return identity
}

export function isServerIdentity(x: ServerIdentity | NextResponse): x is ServerIdentity {
  return !(x instanceof NextResponse)
}
