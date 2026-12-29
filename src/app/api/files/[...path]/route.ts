import { NextRequest, NextResponse } from 'next/server'
import { getServerIdentity } from '@/lib/auth-server'
import { mayOpenFile } from '@/lib/file-access'
import { openFile } from '@/lib/file-storage'
import { contentTypeOf, opensInBrowser, parseFileAddress } from '@/lib/uploads'

/* ------------------------------------------------------------------ */
/* GET /api/files/<folder>/<owner>/<name> — opens an uploaded file,    */
/* for the people who may see what it is attached to                   */
/* ------------------------------------------------------------------ */

// This opens in a tab of its own, so the answer is a sentence to read.
const refuse = (message: string, status: number) =>
  new NextResponse(message, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })

export async function GET(req: NextRequest) {
  const identity = getServerIdentity(req)
  if (!identity) return refuse('Log in to open this file.', 401)

  const address = parseFileAddress(req.nextUrl.pathname)
  if (!address) return refuse('This file does not exist.', 404)
  if (!(await mayOpenFile(identity, address))) return refuse('You cannot open this file. Only the people it was shared with can.', 403)

  let file: Awaited<ReturnType<typeof openFile>>
  try {
    file = await openFile(address.path, req.headers.get('if-none-match'))
  } catch (err) {
    console.error('[files] could not open a file:', err)
    return refuse('The file could not be opened. Try again in a moment.', 502)
  }
  if (!file) return refuse('This file does not exist.', 404)

  const headers = new Headers({
    ETag: file.etag,
    // private: only the person's own browser may keep a copy. no-cache: it asks
    // here again each time, so access that was taken away stays taken away.
    'Cache-Control': address.kind === 'PHOTO' ? 'private, max-age=86400' : 'private, no-cache',
  })
  if (!file.stream) return new NextResponse(null, { status: 304, headers })

  headers.set('Content-Type', contentTypeOf(address.path))
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Content-Disposition', opensInBrowser(address.path) ? 'inline' : 'attachment')
  if (file.size !== null) headers.set('Content-Length', String(file.size))
  return new NextResponse(file.stream, { headers })
}
