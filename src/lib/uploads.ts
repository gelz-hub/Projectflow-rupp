/* ------------------------------------------------------------------ */
/* What may be uploaded, and the address an uploaded file gets.        */
/* Shared by the server and the screens.                               */
/* ------------------------------------------------------------------ */

export const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50 MB

/** The type is always taken from this list, never from what the browser says it is. */
const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  zip: 'application/zip', txt: 'text/plain; charset=utf-8', csv: 'text/csv; charset=utf-8', json: 'application/json',
}
const IMAGES = ['jpg', 'jpeg', 'png', 'webp', 'gif']

/** For the accept attribute of a file input. */
export const ACCEPTED_FILES = Object.keys(CONTENT_TYPES).map((extension) => `.${extension}`).join(',')

const extensionOf = (name: string) => name.split('.').pop()?.toLowerCase() ?? ''

export const contentTypeOf = (name: string) => CONTENT_TYPES[extensionOf(name)] ?? 'application/octet-stream'

/** Pictures, PDFs and text open in a tab. Everything else is downloaded. */
export const opensInBrowser = (name: string) => [...IMAGES, 'pdf', 'txt'].includes(extensionOf(name))

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** PHOTO is a profile photo, which everybody who signs in may see. */
export type UploadKind = 'FILE' | 'PHOTO'

/** The file's extension, or why it cannot be uploaded. */
export function checkUpload(name: string, size: number, kind: UploadKind): { extension: string } | { error: string } {
  const extension = extensionOf(name)
  if (kind === 'PHOTO' && !IMAGES.includes(extension)) return { error: 'Choose a JPG, PNG, WEBP or GIF picture' }
  if (!(extension in CONTENT_TYPES)) return { error: 'This kind of file is not allowed. You can add pictures, PDF, Word, Excel, PowerPoint, ZIP, TXT, CSV and JSON files.' }
  if (size === 0) return { error: 'This file is empty' }
  if (size > MAX_FILE_SIZE) return { error: `The file can be ${formatFileSize(MAX_FILE_SIZE)} at most. Yours is ${formatFileSize(size)}.` }
  return { extension }
}

/** What the upload routes answer. A chat message keeps all of it. */
export interface FileMetadata {
  url: string
  originalName: string
  fileName: string
  size: number
  sizeLabel: string
  mimeType: string
  extension: string
  isImage: boolean
}

export function fileMetadata(path: string, originalName: string, size: number): FileMetadata {
  const extension = extensionOf(path)
  return {
    url: fileAddress(path), originalName, fileName: path.split('/').pop()!, size, sizeLabel: formatFileSize(size),
    mimeType: contentTypeOf(path), extension, isImage: IMAGES.includes(extension),
  }
}

/* ------------------------------------------------------------------ */
/* A stored file's path is <folder>/<who uploaded it>/<random name>.   */
/* The server chooses it, so the owner in it can be trusted.           */
/* ------------------------------------------------------------------ */

const ADDRESS = /^\/api\/files\/((files|photos)\/([\w-]+)\/[\w-]+\.\w+)$/

export const fileAddress = (path: string) => `/api/files/${path}`

export function parseFileAddress(url: string): { path: string; kind: UploadKind; ownerId: string } | null {
  const found = ADDRESS.exec(url)
  return found && { path: found[1], kind: found[2] === 'photos' ? 'PHOTO' : 'FILE', ownerId: found[3] }
}
