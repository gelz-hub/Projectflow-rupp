import { SignJWT, jwtVerify } from 'jose'
import type { Role } from '@/lib/store'

export const SESSION_COOKIE = 'rupp_session'

const DEV_FALLBACK_SECRET = 'rupp-projectflow-dev-secret-do-not-use-in-production'

// In production the app MUST refuse to start with the well-known dev fallback —
// otherwise anyone who can read this file can forge a session for any role.
// Local dev keeps the fallback so `bun run dev` works with no setup.
if (!process.env.SESSION_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error(
    'SESSION_SECRET is not set. Refusing to start in production with the insecure dev fallback. ' +
    'Generate one with `openssl rand -base64 48` and set it in the environment.'
  )
}

export const SESSION_SECRET = process.env.SESSION_SECRET || DEV_FALLBACK_SECRET

// Each Vercel project signs with its own key, so a sign-in on a test site never
// works on the live site, even when both were given the same SESSION_SECRET.
const project = process.env.VERCEL_PROJECT_ID
const secretKey = new TextEncoder().encode(project ? `${SESSION_SECRET}:${project}` : SESSION_SECRET)

const SHORT_SESSION_SECONDS = 60 * 60 * 24 // 1 day
const REMEMBER_ME_SECONDS = 60 * 60 * 24 * 30 // 30 days

export interface SessionPayload {
  sub: string // user id
  role: Role
  /** User.sessionVersion when they signed in. The sign-in ends when that number goes up. */
  version: number
}

export async function createSessionToken(payload: SessionPayload, rememberMe: boolean): Promise<{ token: string; maxAge: number }> {
  const maxAge = rememberMe ? REMEMBER_ME_SECONDS : SHORT_SESSION_SECONDS
  const token = await new SignJWT({ role: payload.role, v: payload.version })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + maxAge)
    .sign(secretKey)
  return { token, maxAge }
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey)
    if (!payload.sub || !payload.role) return null
    return { sub: payload.sub, role: payload.role as Role, version: typeof payload.v === 'number' ? payload.v : 0 }
  } catch {
    return null
  }
}
