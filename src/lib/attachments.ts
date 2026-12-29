import { parseFileAddress } from '@/lib/uploads'

/* ------------------------------------------------------------------ */
/* A report or a proposal carries one attachment: a link to a file     */
/* somewhere else (Google Drive, usually), or a file uploaded here.    */
/* Both are kept in fileUrl. Used by the server and the screens.       */
/* ------------------------------------------------------------------ */

/** Files from before /api/files existed. They are in public/uploads. */
const OLD_UPLOAD = /^\/uploads\/(?:[\w-]+\/)*[\w-]+\.\w+$/
const MAX_LINK = 2000

export const isUploadedFile = (url: string) => parseFileAddress(url) !== null || OLD_UPLOAD.test(url)

/**
 * Turns what a person pasted into a web address, or null when it is not one.
 * Other people open these links, so only http and https are allowed.
 */
export function parseLink(text: string): string | null {
  const typed = text.trim()
  if (!typed || typed.length > MAX_LINK || /\s/.test(typed)) return null
  try {
    // People often leave out the https:// part.
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(typed) ? typed : `https://${typed}`)
    // "https://drive.google.com@other.site" opens other.site, so names in front of the address are refused.
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || !/\.[^.]+$/.test(url.hostname)) return null
    return url.href
  } catch {
    return null
  }
}

/** What to store, or an error. A link never keeps a name, so it cannot pretend to be something else. */
export function checkAttachment(url: string | null, name: string | null): { fileUrl: string | null; fileName: string | null } | { error: string } {
  if (!url) return { fileUrl: null, fileName: null }
  if (isUploadedFile(url)) return { fileUrl: url, fileName: name?.slice(0, 200) || null }
  const link = parseLink(url)
  return link ? { fileUrl: link, fileName: null } : { error: 'That is not a web link. Copy the whole link, starting with https://' }
}

/** The site a link leads to, such as "drive.google.com". */
export const linkSite = (link: string) => new URL(link).hostname.replace(/^www\./, '')
