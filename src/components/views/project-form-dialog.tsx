'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { Loader2, Plus, Save, Search } from 'lucide-react'
import { useFetch } from '@/hooks/use-fetch'
import { parseJson } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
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
interface TeamMember {
  name: string
  avatar: string
}
export interface ProjectFormData {
  id: string
  title: string
  description: string
  coverImage: string
  status: string
  progress: number
  deadline: string
  supervisorId?: string | null
  supervisorName: string
  departmentId?: string | null
  teamMembers?: string | null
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
  { id: 'IN_PROGRESS', label: 'In Progress' },
  { id: 'UNDER_REVIEW', label: 'Under Review' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'OVERDUE', label: 'Overdue' },
]

function toDateInputValue(iso: string) {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

function initials(name: string) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('')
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
  const [memberSearch, setMemberSearch] = React.useState('')
  const [selectedMembers, setSelectedMembers] = React.useState<Record<string, TeamMember>>({})
  const [saving, setSaving] = React.useState(false)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  const { data: supervisorsData } = useFetch<{ items: UserRow[] }>(open ? '/api/users?role=SUPERVISOR' : null, [open])
  const { data: facultyData } = useFetch<{ items: UserRow[] }>(open ? '/api/users?role=FACULTY' : null, [open])
  const { data: studentsData } = useFetch<{ items: UserRow[] }>(open ? '/api/users?role=STUDENT' : null, [open])
  const { data: deptsData } = useFetch<{ items: DeptRow[] }>(open ? '/api/departments' : null, [open])

  const supervisors = [...(supervisorsData?.items ?? []), ...(facultyData?.items ?? [])]
  const students = studentsData?.items ?? []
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
      setStatus(project.status)
      setProgress(String(project.progress))
      setSupervisorId(project.supervisorId || '')
      setDepartmentId(project.departmentId || '')
      setTagsInput(parseJson<string[]>(project.tags, []).join(', '))
      const members = parseJson<TeamMember[]>(project.teamMembers, [])
      const byName: Record<string, TeamMember> = {}
      for (const m of members) byName[m.name] = m
      setSelectedMembers(byName)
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
      setSelectedMembers({})
    }
    setMemberSearch('')
  }, [open, mode, project])

  function toggleMember(u: UserRow) {
    setSelectedMembers((prev) => {
      const next = { ...prev }
      if (next[u.name]) delete next[u.name]
      else next[u.name] = { name: u.name, avatar: u.avatar || '' }
      return next
    })
  }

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
    const teamMembers = Object.values(selectedMembers)

    const payload = {
      title: title.trim(),
      description: description.trim(),
      coverImage: coverImage.trim() || undefined,
      deadline: new Date(deadline).toISOString(),
      status,
      progress: Number(progress),
      supervisorId,
      departmentId: departmentId || null,
      teamMembers,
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

  const filteredStudents = students.filter((s) =>
    !memberSearch || s.name.toLowerCase().includes(memberSearch.toLowerCase())
  )
  const selectedList = Object.values(selectedMembers)

  return (
    <Dialog open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Create a new project' : 'Edit project'}</DialogTitle>
          <DialogDescription>
            {mode === 'create'
              ? 'Set up a new research project with a supervisor, deadline, and team.'
              : 'Update the project details, status, and team.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="p-title">Title</Label>
            <Input
              id="p-title"
              placeholder="Adaptive Learning Platform for STEM Education"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={!!errors.title}
            />
            {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="p-desc">Description</Label>
            <Textarea
              id="p-desc"
              placeholder="Briefly describe the goals, scope, and expected outcomes of the project…"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              aria-invalid={!!errors.description}
            />
            {errors.description && <p className="text-xs text-destructive">{errors.description}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="p-cover">Cover image URL (optional)</Label>
            <Input
              id="p-cover"
              placeholder="https://images.unsplash.com/photo-…"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              aria-invalid={!!errors.coverImage}
            />
            {errors.coverImage && <p className="text-xs text-destructive">{errors.coverImage}</p>}
            {coverImage.trim() && !errors.coverImage && (
              <div className="mt-1 aspect-[16/6] w-full overflow-hidden rounded-md border bg-muted">
                <img
                  src={coverImage.trim()}
                  alt="Cover preview"
                  className="h-full w-full object-cover"
                  onError={(e) => (e.currentTarget.style.display = 'none')}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-deadline">Deadline</Label>
              <Input
                id="p-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                aria-invalid={!!errors.deadline}
              />
              {errors.deadline && <p className="text-xs text-destructive">{errors.deadline}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger id="p-status" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-supervisor">Supervisor</Label>
              <Select value={supervisorId} onValueChange={setSupervisorId}>
                <SelectTrigger id="p-supervisor" className="w-full" aria-invalid={!!errors.supervisorId}>
                  <SelectValue placeholder="Select a supervisor" />
                </SelectTrigger>
                <SelectContent>
                  {supervisors.map((u) => (
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.supervisorId && <p className="text-xs text-destructive">{errors.supervisorId}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-dept">Department (optional)</Label>
              <Select value={departmentId || '__none'} onValueChange={(v) => setDepartmentId(v === '__none' ? '' : v)}>
                <SelectTrigger id="p-dept" className="w-full"><SelectValue placeholder="No department" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">No department</SelectItem>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="p-progress">Progress (%)</Label>
              <Input
                id="p-progress"
                type="number"
                min="0"
                max="100"
                value={progress}
                onChange={(e) => setProgress(e.target.value)}
                aria-invalid={!!errors.progress}
              />
              {errors.progress && <p className="text-xs text-destructive">{errors.progress}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-tags">Tags (comma-separated, optional)</Label>
              <Input
                id="p-tags"
                placeholder="Machine Learning, NLP, Education"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Team members (optional)</Label>
            {selectedList.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-1">
                {selectedList.map((m) => (
                  <span key={m.name} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs">
                    {m.name}
                  </span>
                ))}
              </div>
            )}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Search students to add…"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                className="pl-8 h-8 text-sm"
              />
            </div>
            <div className="max-h-40 overflow-y-auto scrollbar-thin rounded-md border divide-y">
              {filteredStudents.length === 0 ? (
                <div className="p-3 text-xs text-muted-foreground text-center">No students found</div>
              ) : (
                filteredStudents.map((s) => (
                  <label
                    key={s.id}
                    className="flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-muted/50"
                  >
                    <Checkbox
                      checked={!!selectedMembers[s.name]}
                      onCheckedChange={() => toggleMember(s)}
                    />
                    <Avatar className="size-6">
                      {s.avatar && <AvatarImage src={s.avatar} alt={s.name} />}
                      <AvatarFallback className="text-[9px]">{initials(s.name)}</AvatarFallback>
                    </Avatar>
                    <span className="truncate">{s.name}</span>
                  </label>
                ))
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="size-4 animate-spin" /> {mode === 'create' ? 'Creating…' : 'Saving…'}
              </>
            ) : mode === 'create' ? (
              <>
                <Plus className="size-4" /> Create project
              </>
            ) : (
              <>
                <Save className="size-4" /> Save changes
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default ProjectFormDialog
