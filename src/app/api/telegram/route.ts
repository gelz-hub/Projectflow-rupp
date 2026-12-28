import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { rateLimit } from '@/lib/rate-limit'
import { createConnectLink, disconnect, telegramReady } from '@/lib/telegram'

/* The signed-in person's own Telegram connection. */
/* GET: is it connected?  POST: a link to connect.  DELETE: disconnect. */

const ROLES = ['STUDENT', 'SUPERVISOR', 'ADMIN'] as const

export async function GET(req: NextRequest) {
  const identity = requireRole(req, [...ROLES])
  if (!isServerIdentity(identity)) return identity
  const account = await db.telegramAccount.findUnique({ where: { userId: identity.userId }, select: { connectedAt: true } })
  return NextResponse.json({ ready: telegramReady(), connected: !!account })
}

export async function POST(req: NextRequest) {
  const identity = requireRole(req, [...ROLES])
  if (!isServerIdentity(identity)) return identity
  if (!telegramReady()) return NextResponse.json({ error: 'Telegram is not set up yet' }, { status: 503 })
  if (!rateLimit(`telegram:${identity.userId}`, 5, 60_000).ok) {
    return NextResponse.json({ error: 'Too many tries. Wait a minute.' }, { status: 429 })
  }
  try {
    return NextResponse.json({ url: await createConnectLink(identity.userId) })
  } catch (err) {
    console.error('[telegram]', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Telegram does not answer. Please try again later.' }, { status: 502 })
  }
}

export async function DELETE(req: NextRequest) {
  const identity = requireRole(req, [...ROLES])
  if (!isServerIdentity(identity)) return identity
  await disconnect(identity.userId)
  return NextResponse.json({ ok: true })
}
