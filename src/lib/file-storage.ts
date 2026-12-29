import { mkdir, writeFile } from 'fs/promises'
import path from 'path'
import { randomUUID } from 'crypto'

/* ------------------------------------------------------------------ */
/* Where uploaded files are kept. This is the only place that knows:   */
/* to move to online storage, change saveFile here, and isUploadedFile */
/* in lib/attachments.ts, which recognises the addresses it returns.   */
/* ------------------------------------------------------------------ */

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads')

export interface StoredFile { url: string; storedName: string }

/** Saves a file under a new random name and returns the address that opens it. */
export async function saveFile(file: File, extension: string): Promise<StoredFile> {
  const storedName = `${randomUUID()}.${extension}`
  await mkdir(UPLOAD_DIR, { recursive: true })
  await writeFile(path.join(UPLOAD_DIR, storedName), Buffer.from(await file.arrayBuffer()))
  return { url: `/uploads/${storedName}`, storedName }
}
