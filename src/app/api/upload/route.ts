import { NextRequest, NextResponse } from 'next/server'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { newFilePath, saveFile, storageMissing } from '@/lib/file-storage'
import { rateLimit } from '@/lib/rate-limit'
import { MAX_FILE_SIZE, ACCEPTED_FILES, checkUpload, fileMetadata, formatFileSize } from '@/lib/uploads'

/* ------------------------------------------------------------------ */
/* POST /api/upload — multipart form with `file`, and kind=PHOTO for a */
/* profile photo. Answers { file: FileMetadata }. The screens use it   */
/* only without online storage: Vercel refuses requests over 4.5 MB.   */
/* See uploadFile in src/lib/upload-file.ts.                           */
/* ------------------------------------------------------------------ */

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity
  if (storageMissing()) return NextResponse.json({ error: 'File storage is not connected yet. Add a link instead.' }, { status: 503 })

  // Cap storage-fill abuse: 20 uploads per user per minute.
  const limit = rateLimit(`upload:${identity.userId}`, 20, 60_000)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many uploads. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }

  const form = await req.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'No file was sent' }, { status: 400 })
  const kind = form?.get('kind') === 'PHOTO' ? 'PHOTO' : 'FILE'
  const checked = checkUpload(file.name, file.size, kind)
  if ('error' in checked) return NextResponse.json({ error: checked.error }, { status: 400 })

  try {
    const path = newFilePath(identity.userId, checked.extension, kind)
    await saveFile(path, file)
    return NextResponse.json({ file: fileMetadata(path, file.name, file.size) })
  } catch (err) {
    console.error('[upload] error:', err)
    return NextResponse.json({ error: 'The file could not be saved. Try again in a moment.' }, { status: 500 })
  }
}

/* GET — simple health/describe endpoint */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/upload',
    method: 'POST',
    maxSize: formatFileSize(MAX_FILE_SIZE),
    allowedExtensions: ACCEPTED_FILES.replaceAll('.', '').split(','),
  })
}
