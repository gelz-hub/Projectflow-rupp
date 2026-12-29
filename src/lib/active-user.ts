import { db } from '@/lib/db'
import type { SessionPayload } from '@/lib/session'
import type { Role } from '@/lib/store'

/* ------------------------------------------------------------------ */
/* A session cookie lives for up to 30 days, so it can't be the last    */
/* word on who may come in. proxy.ts asks here on every request whether */
/* the person still has an account, which role it has now, and whether   */
/* this sign-in is from before their password was reset.                */
/* ------------------------------------------------------------------ */

export const LOGIN_CAPABLE_ROLES: string[] = ['STUDENT', 'SUPERVISOR', 'ADMIN'] satisfies Role[]

/** One page sends many requests at once. Another server learns about a change after this long. */
const KEEP_MS = 10_000

type Account = { role: Role; version: number } | null
type Entry = { account: Promise<Account>; until: number }
// Shared, because the proxy and the routes can load their own copy of this file.
const shared = globalThis as unknown as { activeAccounts?: Map<string, Entry> }
const accounts = (shared.activeAccounts ??= new Map())

function load(userId: string): Promise<Account> {
  const account = db.user
    .findUnique({ where: { id: userId }, select: { role: true, removedAt: true, sessionVersion: true } })
    .then((u) => (u && !u.removedAt && LOGIN_CAPABLE_ROLES.includes(u.role) ? { role: u.role as Role, version: u.sessionVersion } : null))
  const entry = { account, until: Date.now() + KEEP_MS }
  accounts.set(userId, entry)
  account.catch(() => { if (accounts.get(userId) === entry) accounts.delete(userId) })
  return account
}

/**
 * The role now of the person in this session, or null when they were removed,
 * cannot sign in, or the session has ended. Throws when the database does not answer.
 */
export async function activeRole({ sub, version }: SessionPayload): Promise<Role | null> {
  const known = accounts.get(sub)
  let account = await (known && known.until > Date.now() ? known.account : load(sub))
  // Signed in after a reset that this server has not heard of yet.
  if (account && version > account.version) account = await load(sub)
  return account?.version === version ? account.role : null
}

/** Call after changing somebody's role or sessionVersion, or removing or restoring them. */
export const forgetActiveRole = (userId: string) => { accounts.delete(userId) }
