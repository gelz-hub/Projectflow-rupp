'use client'

import * as React from 'react'
import { FileText, Link2 } from 'lucide-react'
import { toast } from 'sonner'
import { Field } from '@/components/blocks'
import { Input } from '@/components/ui/input'
import { isUploadedFile, linkSite, parseLink } from '@/lib/attachments'
import { uploadFile } from '@/lib/upload-file'
import { ACCEPTED_FILES, opensInBrowser } from '@/lib/uploads'

export interface UploadedFile { url: string; name: string | null }

/** The attachment as other people see it: an uploaded file, or a link with the site it opens. */
export function AttachmentRow({ url, name, title, detail, onRemove, disabled }: UploadedFile & { title?: string; detail?: string; onRemove?: () => void; disabled?: boolean }) {
  const uploaded = isUploadedFile(url)
  const link = uploaded ? null : parseLink(url)
  const Icon = uploaded ? FileText : Link2
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-3 border-foreground p-4">
      <Icon aria-hidden className="size-6 shrink-0" />
      <span className="min-w-0 flex-1 basis-[180px]">
        <span className="block text-[17px] font-bold break-words">{title ?? (link ? `Link to ${linkSite(link)}` : name || 'File')}</span>
        {detail && <span className="block text-[15px] break-words">{detail}</span>}
        {link && !detail && <span className="block text-[15px]">The file can change after it was sent.</span>}
      </span>
      {(uploaded || link) && <a href={link ?? url} target="_blank" rel="noreferrer" download={uploaded && !opensInBrowser(url) ? name ?? true : undefined} className="link inline-flex min-h-11 shrink-0 items-center">Open</a>}
      {onRemove && <button type="button" disabled={disabled} className="link min-h-11 shrink-0" onClick={onRemove}>Remove</button>}
    </div>
  )
}

/** The starting values for AttachmentField from what was saved. */
export function splitAttachment(url: string | null | undefined, name: string | null | undefined): { link: string; file: UploadedFile | null } {
  return url && isUploadedFile(url) ? { link: '', file: { url, name: name ?? null } } : { link: url ?? '', file: null }
}

/** Paste a link, or upload a file instead. The link is saved together with the rest of the form. */
export function AttachmentField({
  id, link, onLink, file, onFile, disabled,
  label = 'Link to your file (optional)',
  hint = "In Google Drive, press Share and choose “Anyone with the link”. If you don't, your supervisor can't open it.",
}: {
  id: string
  link: string
  onLink: (link: string) => void
  file: UploadedFile | null
  onFile: (file: UploadedFile | null) => void | Promise<void>
  disabled?: boolean
  label?: string
  hint?: string
}) {
  const [uploading, setUploading] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const address = parseLink(link)

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const chosen = input.files?.[0]
    if (!chosen) return
    setUploading(true)
    try {
      const { url, originalName } = await uploadFile(chosen)
      await onFile({ url, name: originalName })
    } catch (err) {
      toast.error('Could not add the file', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setUploading(false)
      input.value = ''
    }
  }

  if (file) return <AttachmentRow {...file} disabled={disabled} onRemove={() => onFile(null)} />
  return (
    <div className="flex flex-col gap-3">
      <Field
        id={id}
        label={label}
        error={link.trim() && !address ? 'That is not a web link. Copy the whole link, starting with https://' : undefined}
        hint={hint}
      >
        <Input id={id} type="url" inputMode="url" placeholder="https://drive.google.com/…" value={link} onChange={(e) => onLink(e.target.value)} aria-invalid={!!link.trim() && !address} />
      </Field>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {address && <a href={address} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center">Check that it opens</a>}
        <input ref={fileRef} type="file" accept={ACCEPTED_FILES} className="hidden" onChange={upload} />
        <button type="button" className="link min-h-11" disabled={disabled || uploading} onClick={() => fileRef.current?.click()}>{uploading ? 'Uploading…' : 'Upload a file instead'}</button>
      </div>
    </div>
  )
}
