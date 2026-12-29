import { checkUpload, contentTypeOf, type FileMetadata, type UploadKind } from '@/lib/uploads'

const LARGE = 10 * 1024 * 1024 // sent in parts, so a lost connection only repeats one part
const NO_CONNECTION = 'The file was not sent. Check your internet and try again.'

/**
 * Uploads a file from the browser: straight to online storage when the app has
 * it, otherwise through the app. Throws an error with a message to show.
 */
export async function uploadFile(file: File, { kind = 'FILE', onProgress }: { kind?: UploadKind; onProgress?: (percent: number) => void } = {}): Promise<FileMetadata> {
  const checked = checkUpload(file.name, file.size, kind)
  if ('error' in checked) throw new Error(checked.error)

  const res = await fetch('/api/upload/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: file.name, size: file.size, kind }),
  }).catch(() => null)
  if (!res) throw new Error(NO_CONNECTION)
  const start = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(start.error ?? 'Upload failed')
  if (!start.direct) return uploadThroughApp(file, kind, onProgress)

  const { put } = await import('@vercel/blob/client')
  try {
    await put(start.direct.path, file, {
      access: 'private',
      token: start.direct.token,
      contentType: contentTypeOf(start.direct.path),
      multipart: file.size > LARGE,
      onUploadProgress: ({ percentage }) => onProgress?.(Math.round(percentage)),
    })
  } catch (err) {
    console.error('[upload] online storage refused the file:', err)
    throw new Error(NO_CONNECTION)
  }
  return start.file
}

// XMLHttpRequest, because fetch cannot tell how much was sent.
function uploadThroughApp(file: File, kind: UploadKind, onProgress?: (percent: number) => void): Promise<FileMetadata> {
  return new Promise((resolve, reject) => {
    const form = new FormData()
    form.append('file', file)
    form.append('kind', kind)
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/upload')
    xhr.responseType = 'json'
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => (xhr.status === 200 && xhr.response?.file ? resolve(xhr.response.file) : reject(new Error(xhr.response?.error ?? 'Upload failed')))
    xhr.onerror = () => reject(new Error(NO_CONNECTION))
    xhr.send(form)
  })
}
