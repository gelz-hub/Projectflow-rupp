'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useFetch } from '@/hooks/use-fetch'
import { parseJson } from '@/lib/utils'
import { Field } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'

/* ---------- types ---------- */
export interface ProjectFormData {
  id: string
  title: string
  description: string
  coverImage: string
  status: string
  /** The status somebody chose. `status` says OVERDUE when the deadline has passed. */
  chosenStatus?: string
  progress: number
  deadline: string
  supervisorId?: string | null
  supervisorName: string
  departmentId?: string | null
  tags?: string | null
  featured?: boolean
}
interface UserRow {
  id: string
  name: string
  avatar: string | null
  role: string
}
interface DeptRow {
  id: string
  name: string
}

const STATUS_OPTIONS = [
  { id: 'IN_PROGRESS', label: 'In progress' },
  { id: 'UNDER_REVIEW', label: 'Under review' },
  { id: 'COMPLETED', label: 'Completed' },
]

function toDateInputValue(iso: string) {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  mode,
  project,
  onSaved,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  mode: 'create' | 'edit'
  project?: ProjectFormData
  onSaved?: (project: unknown) => void
}) {
  const [title, setTitle] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [coverImage, setCoverImage] = React.useState('')
  const [deadline, setDeadline] = React.useState('')
  const [status, setStatus] = React.useState('IN_PROGRESS')
  const [progress, setProgress] = React.useState('0')
  const [supervisorId, setSupervisorId] = React.useState('')
  const [departmentId, setDepartmentId] = React.useState('')
  const [tagsInput, setTagsInput] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  const { data: supervisorsData } = useFetch<{ items: UserRow[] }>(open ? '/api/users?role=SUPERVISOR' : null, [open])
  const { data: facultyData } = useFetch<{ items: UserRow[] }>(open ? '/api/users?role=FACULTY' : null, [open])
  const { data: deptsData } = useFetch<{ items: DeptRow[] }>(open ? '/api/departments' : null, [open])

  const listed = [...(supervisorsData?.items ?? []), ...(facultyData?.items ?? [])]
  // A finished project can still have a supervisor who was removed.
  const current = project?.supervisorId && supervisorsData && facultyData && !listed.some((s) => s.id === project.supervisorId)
    ? [{ id: project.supervisorId, name: project.supervisorName ?? 'Current supervisor' } as UserRow]
    : []
  const supervisors = [...listed, ...current]
  const departments = deptsData?.items ?? []

  // Reset / hydrate form whenever the dialog opens
  React.useEffect(() => {
    if (!open) return
    setErrors({})
    if (mode === 'edit' && project) {
      setTitle(project.title)
      setDescription(project.description)
      setCoverImage(project.coverImage)
      setDeadline(toDateInputValue(project.deadline))
      setStatus(project.chosenStatus ?? project.status)
      setProgress(String(project.progress))
      setSupervisorId(project.supervisorId || '')
      setDepartmentId(project.departmentId || '')
      setTagsInput(parseJson<string[]>(project.tags, []).join(', '))
    } else {
      setTitle('')
      setDescription('')
      setCoverImage('')
      setDeadline('')
      setStatus('IN_PROGRESS')
      setProgress('0')
      setSupervisorId('')
      setDepartmentId('')
      setTagsInput('')
    }
  }, [open, mode, project])

  function validate() {
    const e: Record<string, string> = {}
    if (!title.trim() || title.trim().length < 3) e.title = 'Title must be at least 3 characters'
    if (!description.trim() || description.trim().length < 10) e.description = 'Description must be at least 10 characters'
    if (!deadline) e.deadline = 'Deadline is required'
    else if (isNaN(new Date(deadline).getTime())) e.deadline = 'Invalid date'
    if (!supervisorId) e.supervisorId = 'Supervisor is required'
    const prog = Number(progress)
    if (isNaN(prog) || prog < 0 || prog > 100) e.progress = 'Progress must be between 0 and 100'
    if (coverImage.trim() && !/^https?:\/\//i.test(coverImage.trim())) e.coverImage = 'Must be a valid URL starting with http(s)://'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSave() {
    if (!validate()) {
      toast.error('Please fix the highlighted fields')
      return
    }
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    const payload = {
      title: title.trim(),
      description: description.trim(),
      coverImage: coverImage.trim() || undefined,
      deadline: new Date(deadline).toISOString(),
      status,
      progress: Number(progress),
      supervisorId,
      departmentId: departmentId || null,
      tags,
    }

    setSaving(true)
    try {
      const res = await fetch(mode === 'create' ? '/api/projects' : `/api/projects/${project?.id}`, {
        method: mode === 'create' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || 'Request failed')
      toast.success(mode === 'create' ? 'Project created' : 'Project updated', {
        description: title.trim(),
      })
      onOpenChange(false)
      onSaved?.(json.item)
    } catch (err) {
      toast.error(mode === 'create' ? 'Failed to create project' : 'Failed to update project', {
        description: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'New project' : 'Edit project'}</DialogTitle>
          <DialogDescription>
            {mode === 'create'
              ? 'Set the supervisor and the deadline. The supervisor then chooses the students on the project page.'
              : 'Change what the project is about, its deadline and how far it is.'}
          </DialogDescription>
        </DialogHeader>
        <Field id="p-title" label="Title" error={errors.title}>
          <Input id="p-title" value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title} />
        </Field>
        <Field id="p-desc" label="What is it about?" error={errors.description}>
          <Textarea id="p-desc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} aria-invalid={!!errors.description} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="p-supervisor" label="Supervisor" error={errors.supervisorId}>
            <Select value={supervisorId} onValueChange={setSupervisorId}>
              <SelectTrigger id="p-supervisor" className="w-full" aria-invalid={!!errors.supervisorId}><SelectValue placeholder="Choose a supervisor" /></SelectTrigger>
              <SelectContent>{supervisors.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field id="p-deadline" label="Deadline" error={errors.deadline}>
            <Input id="p-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} aria-invalid={!!errors.deadline} />
          </Field>
          <Field id="p-status" label="Status" hint="It shows as overdue by itself when the deadline has passed.">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger id="p-status" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{STATUS_OPTIONS.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field id="p-progress" label="How much is done, in percent" error={errors.progress}>
            <Input id="p-progress" type="number" min="0" max="100" value={progress} onChange={(e) => setProgress(e.target.value)} aria-invalid={!!errors.progress} />
          </Field>
          <Field id="p-dept" label="Faculty (optional)">
            <Select value={departmentId || '__none'} onValueChange={(v) => setDepartmentId(v === '__none' ? '' : v)}>
              <SelectTrigger id="p-dept" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">No faculty</SelectItem>
                {departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field id="p-tags" label="Built with (optional)" hint="Put a comma between them.">
            <Input id="p-tags" value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} />
          </Field>
        </div>
        <Field id="p-cover" label="Link to a picture (optional)" error={errors.coverImage}>
          <Input id="p-cover" value={coverImage} onChange={(e) => setCoverImage(e.target.value)} aria-invalid={!!errors.coverImage} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : mode === 'create' ? 'Create project' : 'Save changes'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
