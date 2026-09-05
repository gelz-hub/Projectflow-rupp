import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { randomUUID } from 'crypto'
import { requireRole, isServerIdentity } from '@/lib/auth-server'
import { rateLimit } from '@/lib/rate-limit'

/* ------------------------------------------------------------------ */
/* File upload endpoint — used by the chat composer (paperclip icon)   */
/* ------------------------------------------------------------------ */
/* Contract (matches src/components/views/messages.tsx):               */
/*   POST multipart/form-data:                                         */
/*     - file:     File (the uploaded file)                            */
/*     - senderId: string (optional, for logging/audit)               */
/*   Returns 200: { file: FileMetadata }                               */
/*   where FileMetadata = {                                            */
/*     url, originalName, fileName, size, sizeLabel,                   */
/*     mimeType, extension, isImage                                    */
/*   }                                                                 */
/* ------------------------------------------------------------------ */

const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50 MB — matches client-side check
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads')
const PUBLIC_URL_PREFIX = '/uploads'

const ALLOWED_EXTENSIONS = new Set([
  'jpg', 'jpeg', 'png', 'webp', 'gif',
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
  'zip', 'txt', 'csv', 'json',
])
const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif'])

function getFileExt(name: string): string {
  return name.split('.').pop()?.toLowerCase() || ''
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export async function POST(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  // Cap disk-fill abuse: 20 uploads per user per minute.
  const limit = rateLimit(`upload:${identity.userId}`, 20, 60_000)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many uploads. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }

  try {
    const contentType = req.headers.get('content-type') || ''
    if (!contentType.includes('multipart/form-data') && !contentType.includes('application/x-www-form-urlencoded')) {
      return NextResponse.json(
        { error: 'Expected multipart/form-data request.' },
        { status: 400 }
      )
    }

    let formData: FormData
    try {
      formData = await req.formData()
    } catch {
      return NextResponse.json(
        { error: 'No file provided. Attach a file to the "file" field.' },
        { status: 400 }
      )
    }
    const file = formData.get('file')
    // senderId is optional — kept for future audit/logging
    // const senderId = formData.get('senderId')

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: 'No file provided. Attach a file to the "file" field.' },
        { status: 400 }
      )
    }

    // ----- Validate extension -----
    const ext = getFileExt(file.name)
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          error: `File type .${ext} not allowed.`,
          description: 'Supported: JPG, PNG, WEBP, GIF, PDF, DOC, DOCX, XLSX, PPTX, ZIP, TXT, CSV, JSON',
        },
        { status: 400 }
      )
    }

    // ----- Validate size -----
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          error: 'File too large',
          description: `Maximum size is ${formatFileSize(MAX_FILE_SIZE)}. Your file is ${formatFileSize(file.size)}.`,
        },
        { status: 413 }
      )
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: 'File is empty.' },
        { status: 400 }
      )
    }

    // ----- Ensure upload directory exists -----
    if (!existsSync(UPLOAD_DIR)) {
      await mkdir(UPLOAD_DIR, { recursive: true })
    }

    // ----- Generate unique filename (UUID + original extension) -----
    const uniqueName = `${randomUUID()}.${ext}`
    const filePath = path.join(UPLOAD_DIR, uniqueName)

    // ----- Write file to disk -----
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(filePath, buffer)

    // ----- Build metadata response -----
    const isImage = IMAGE_EXTENSIONS.has(ext)
    const metadata = {
      url: `${PUBLIC_URL_PREFIX}/${uniqueName}`,
      originalName: file.name,
      fileName: uniqueName,
      size: file.size,
      sizeLabel: formatFileSize(file.size),
      mimeType: file.type || 'application/octet-stream',
      extension: ext,
      isImage,
    }

    return NextResponse.json({ file: metadata })
  } catch (err) {
    console.error('[upload] error:', err)
    return NextResponse.json(
      { error: 'Upload failed', description: err instanceof Error ? err.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

/* GET — simple health/describe endpoint */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/upload',
    method: 'POST',
    maxSize: formatFileSize(MAX_FILE_SIZE),
    allowedExtensions: Array.from(ALLOWED_EXTENSIONS),
  })
}
