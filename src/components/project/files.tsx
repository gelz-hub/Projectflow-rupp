'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useFetch } from '@/hooks/use-fetch'
import { AttachmentField, AttachmentRow, type UploadedFile } from '@/components/attachment'
import { Empty, Field, Loading, Panel } from '@/components/blocks'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { linkSite, parseLink, isUploadedFile } from '@/lib/attachments'
import { MAX_FILE_NAME, type ProjectFileItem, type ProjectFiles as FilesData } from '@/lib/project-files'
import { sentWhen } from '@/components/reports/report-parts'

function AddFileDialog({ url, onClose, onSaved }: { url: string; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = React.useState('')
  const [link, setLink] = React.useState('')
  const [file, setFile] = React.useState<UploadedFile | null>(null)
  const [saving, setSaving] = React.useState(false)
  const address = file?.url ?? parseLink(link)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, url: address }) })
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error)
      toast.success('File added')
      onClose()
      onSaved()
    } catch (err) {
      toast.error('Could not add the file', { description: err instanceof Error ? err.message : undefined })
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add a file</DialogTitle>
          <DialogDescription>Everybody on the project can open it, and so can the admin office.</DialogDescription>
        </DialogHeader>
        {/* noValidate: the browser would refuse a link without https://, which parseLink adds. */}
        <form noValidate className="flex flex-col gap-5" onSubmit={save}>
          <AttachmentField
            id="pf-link"
            label="Link to the file"
            hint="In Google Drive, press Share and choose “Anyone with the link”. If you don't, the others can't open it."
            link={link}
            onLink={setLink}
            file={file}
            onFile={(next) => {
              setFile(next)
              if (next?.name && !name.trim()) setName(next.name.slice(0, MAX_FILE_NAME))
            }}
            disabled={saving}
          />
          <Field id="pf-name" label="Name">
            <Input id="pf-name" value={name} maxLength={MAX_FILE_NAME} placeholder="Project plan" onChange={(e) => setName(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving || !name.trim() || !address}>{saving ? 'Saving…' : 'Add file'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Names the site of a link, so that a friendly name cannot hide where it goes. */
function detail(url: string, rest: string) {
  const link = isUploadedFile(url) ? null : parseLink(url)
  return link ? `Link to ${linkSite(link)}, ${rest}` : rest[0].toUpperCase() + rest.slice(1)
}

export function ProjectFiles({ projectId }: { projectId: string }) {
  const url = `/api/projects/${projectId}/files`
  const { data, error, refetch } = useFetch<FilesData>(url, [url])
  const [adding, setAdding] = React.useState(false)
  const [removing, setRemoving] = React.useState<ProjectFileItem | null>(null)
  if (error && !data) return <Empty title="We could not load the files" action={<Button onClick={refetch}>Try again</Button>} />
  if (!data) return <Loading />

  async function remove(file: ProjectFileItem) {
    try {
      const res = await fetch(`${url}/${file.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error)
      toast.success('File removed')
      refetch()
    } catch (err) {
      toast.error('Could not remove the file', { description: err instanceof Error ? err.message : undefined })
    }
  }

  return (
    <>
      <Panel title="Files" action={data.canAdd && <Button onClick={() => setAdding(true)}>Add a file</Button>}>
        {data.items.length === 0 && <p className="text-[17px]">No files yet.{data.canAdd && ' Add plans, drafts or designs, so everybody on the project can find them here.'}</p>}
        {data.items.map((f) => (
          <AttachmentRow
            key={f.id}
            url={f.url}
            name={f.name}
            title={f.name}
            detail={detail(f.url, `added by ${f.addedByName} ${sentWhen(f.createdAt)}`)}
            onRemove={f.canRemove ? () => setRemoving(f) : undefined}
          />
        ))}
      </Panel>
      {data.sent.length > 0 && (
        <Panel title="Sent with the proposal and reports">
          {data.sent.map((f) => <AttachmentRow key={f.key} url={f.url} name={f.name} detail={`${f.from}, sent ${sentWhen(f.sentAt)}`} />)}
        </Panel>
      )}
      {adding && <AddFileDialog url={url} onClose={() => setAdding(false)} onSaved={refetch} />}
      <AlertDialog open={!!removing} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this file?</AlertDialogTitle>
            <AlertDialogDescription>“{removing?.name}” disappears from this list for everybody on the project.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => removing && remove(removing)}>Remove file</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
