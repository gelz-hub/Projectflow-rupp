import { db } from '@/lib/db'
import type { Role } from '@/lib/store'

/* ------------------------------------------------------------------ */
/* A session cookie lives for up to 30 days, so it can't be the last    */
/* word on who may come in. proxy.ts asks here on every request whether */
/* the person still has an account, and which role it has now.          */
/* ------------------------------------------------------------------ */

export const LOGIN_CAPABLE_ROLES: string[] = ['STUDENT', 'SUPERVISOR', 'ADMIN'] satisfies Role[]

/** One page sends many requests at once. Another server learns about a change after this long. */
const KEEP_MS = 10_000

type Entry = { role: Promise<Role | null>; until: number }
// Shared, because the proxy and the routes can load their own copy of this file.
const shared = globalThis as unknown as { activeRoles?: Map<string, Entry> }
const roles = (shared.activeRoles ??= new Map())

/** The person's role now, or null when they were removed or cannot sign in. Throws when the database does not answer. */
export function activeRole(userId: string): Promise<Role | null> {
  const known = roles.get(userId)
  if (known && known.until > Date.now()) return known.role
  const role = db.user
    .findUnique({ where: { id: userId }, select: { role: true, removedAt: true } })
    .then((u) => (u && !u.removedAt && LOGIN_CAPABLE_ROLES.includes(u.role) ? (u.role as Role) : null))
  const entry = { role, until: Date.now() + KEEP_MS }
  roles.set(userId, entry)
  role.catch(() => { if (roles.get(userId) === entry) roles.delete(userId) })
  return role
}

/** Call after changing somebody's role, or removing or restoring them. */
export const forgetActiveRole = (userId: string) => { roles.delete(userId) }
