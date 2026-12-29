import { randomUUID } from 'crypto'
import { createReadStream } from 'fs'
import { mkdir, stat, writeFile } from 'fs/promises'
import path from 'path'
import { Readable } from 'stream'
import { get, put } from '@vercel/blob'
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client'
import { contentTypeOf, type UploadKind } from '@/lib/uploads'

/* ------------------------------------------------------------------ */
/* Where uploaded files are kept. This is the only place that knows:   */
/* in the private Vercel Blob store when its token is set, otherwise   */
/* in storage/ on this computer. Neither can be opened directly, only  */
/* through /api/files, which checks who is asking.                     */
/* ------------------------------------------------------------------ */

const DISK = path.join(process.cwd(), 'storage')
const TOKEN_LIFETIME = 60 * 60 * 1000 // a large file on a slow connection takes a while

const blobToken = () => process.env.BLOB_READ_WRITE_TOKEN?.trim() || null

export const usesOnlineStorage = () => blobToken() !== null

/** Vercel's own disk is emptied all the time, so files must not be kept there. */
export const storageMissing = () => !usesOnlineStorage() && !!process.env.VERCEL

/** A new path for a file of this person. The original name is never used in it. */
export function newFilePath(ownerId: string, extension: string, kind: UploadKind): string {
  if (!/^[\w-]+$/.test(ownerId)) throw new Error('This user id cannot be used in a path')
  return `${kind === 'PHOTO' ? 'photos' : 'files'}/${ownerId}/${randomUUID()}.${extension}`
}

/**
 * Lets the browser send one file of this size to this path itself. A request
 * to the app can be 4.5 MB at most on Vercel, so larger files need this.
 */
export function uploadToken(filePath: string, size: number): Promise<string> {
  return generateClientTokenFromReadWriteToken({
    token: blobToken()!,
    pathname: filePath,
    maximumSizeInBytes: size,
    allowedContentTypes: [contentTypeOf(filePath)],
    validUntil: Date.now() + TOKEN_LIFETIME,
  })
}

export async function saveFile(filePath: string, file: File): Promise<void> {
  const token = blobToken()
  if (token) {
    await put(filePath, file, { access: 'private', token, contentType: contentTypeOf(filePath) })
    return
  }
  const target = path.join(DISK, filePath)
  await mkdir(path.dirname(target), { recursive: true })
  await writeFile(target, Buffer.from(await file.arrayBuffer()))
}

export interface OpenedFile { stream: ReadableStream | null; etag: string; size: number | null }

/** The file, or null when there is none. stream is null when the browser already has this version. */
export async function openFile(filePath: string, knownEtag: string | null): Promise<OpenedFile | null> {
  const token = blobToken()
  if (token) {
    const found = await get(filePath, { access: 'private', token, ifNoneMatch: knownEtag ?? undefined })
    return found && { stream: found.stream, etag: found.blob.etag, size: found.blob.size }
  }
  const target = path.join(DISK, filePath)
  const info = await stat(target).catch(() => null)
  if (!info?.isFile()) return null
  const etag = `"${info.size}-${Math.trunc(info.mtimeMs)}"`
  return { stream: etag === knownEtag ? null : (Readable.toWeb(createReadStream(target)) as ReadableStream), etag, size: info.size }
}
