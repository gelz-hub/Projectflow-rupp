import { NextRequest, NextResponse } from 'next/server'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { newFilePath, storageMissing, uploadToken, usesOnlineStorage } from '@/lib/file-storage'
import { rateLimit } from '@/lib/rate-limit'
import { checkUpload, fileMetadata } from '@/lib/uploads'

/* ------------------------------------------------------------------ */
/* POST /api/upload/start { name, size, kind } — where the browser     */
/* should send a file. With online storage it gets a one-time token    */
/* and sends the file there itself. Without, it uses POST /api/upload. */
/* ------------------------------------------------------------------ */

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity
  if (storageMissing()) return NextResponse.json({ error: 'File storage is not connected yet. Add a link instead.' }, { status: 503 })
  if (!usesOnlineStorage()) return NextResponse.json({ direct: null })

  const limit = rateLimit(`upload:${identity.userId}`, 20, 60_000)
  if (!limit.ok) {
    return NextResponse.json({ error: 'Too many uploads. Please wait a moment.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } })
  }

  const { name, size, kind } = ((await req.json().catch(() => null)) ?? {}) as { name?: unknown; size?: unknown; kind?: unknown }
  if (typeof name !== 'string' || typeof size !== 'number' || !Number.isInteger(size) || size < 0) {
    return NextResponse.json({ error: 'name and size are required' }, { status: 400 })
  }
  const fileKind = kind === 'PHOTO' ? 'PHOTO' : 'FILE'
  const checked = checkUpload(name, size, fileKind)
  if ('error' in checked) return NextResponse.json({ error: checked.error }, { status: 400 })

  try {
    const path = newFilePath(identity.userId, checked.extension, fileKind)
    return NextResponse.json({ direct: { path, token: await uploadToken(path, size) }, file: fileMetadata(path, name, size) })
  } catch (err) {
    console.error('[upload/start] error:', err)
    return NextResponse.json({ error: 'The upload could not start. Try again in a moment.' }, { status: 500 })
  }
}
