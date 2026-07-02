import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'
import { randomUUID } from 'crypto'

const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50 MB

const ALLOWED_TYPES: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
  'image/gif': ['gif'],
  'application/pdf': ['pdf'],
  'application/msword': ['doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
  'application/vnd.ms-excel': ['xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['xlsx'],
  'application/vnd.ms-powerpoint': ['ppt'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['pptx'],
  'application/zip': ['zip'],
  'application/x-zip-compressed': ['zip'],
  'text/plain': ['txt'],
  'text/csv': ['csv'],
  'application/json': ['json'],
}

const ALLOWED_EXTENSIONS = new Set(
  Object.values(ALLOWED_TYPES).flat()
)

function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() || ''
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const senderId = formData.get('senderId') as string | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!senderId) {
      return NextResponse.json({ error: 'senderId is required' }, { status: 400 })
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large. Maximum size is ${formatFileSize(MAX_FILE_SIZE)}. Your file is ${formatFileSize(file.size)}.` },
        { status: 413 }
      )
    }

    // Validate file type
    const extension = getFileExtension(file.name)
    const mimeType = file.type || ''

    const isAllowedByMime = mimeType && mimeType in ALLOWED_TYPES
    const isAllowedByExt = ALLOWED_EXTENSIONS.has(extension)

    if (!isAllowedByMime && !isAllowedByExt) {
      return NextResponse.json(
        { error: `File type not allowed. Supported: images (JPG, PNG, WEBP, GIF), PDF, DOC, DOCX, XLSX, PPTX, ZIP, TXT, CSV, JSON.` },
        { status: 415 }
      )
    }

    // Generate unique filename to prevent conflicts
    const uuid = randomUUID()
    const safeExt = extension || (isAllowedByMime ? ALLOWED_TYPES[mimeType][0] : 'bin')
    const uniqueFilename = `${uuid}.${safeExt}`

    // Ensure upload directory exists
    const uploadDir = path.join(process.cwd(), 'public', 'uploads')
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true })
    }

    // Write file
    const filePath = path.join(uploadDir, uniqueFilename)
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    await writeFile(filePath, buffer)

    // Determine if it's an image
    const isImage = mimeType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(safeExt)

    // Build the file URL (relative path for the browser)
    const fileUrl = `/uploads/${uniqueFilename}`

    // Build metadata
    const metadata = {
      url: fileUrl,
      originalName: file.name,
      fileName: uniqueFilename,
      size: file.size,
      sizeLabel: formatFileSize(file.size),
      mimeType: mimeType || `application/${safeExt}`,
      extension: safeExt,
      isImage,
      uploadedBy: senderId,
      uploadedAt: new Date().toISOString(),
    }

    return NextResponse.json({ file: metadata })
  } catch (error) {
    console.error('[upload] error:', error)
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({
    maxFileSize: MAX_FILE_SIZE,
    maxFileSizeLabel: formatFileSize(MAX_FILE_SIZE),
    allowedTypes: Object.keys(ALLOWED_TYPES),
  })
}
