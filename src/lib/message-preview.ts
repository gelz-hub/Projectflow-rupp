/** A message in one line, for lists. A file or a voice note is kept in the body as data, which nobody should have to read. */
export function messagePreview(body: string): string {
  if (body.startsWith('__file:')) {
    try {
      const { originalName, isImage } = JSON.parse(body.slice(7)) as { originalName?: string; isImage?: boolean }
      return `${isImage ? 'Picture' : 'File'}: ${originalName ?? 'no name'}`
    } catch {
      return 'File'
    }
  }
  return body.startsWith('__audio:') ? 'Voice message' : body
}
