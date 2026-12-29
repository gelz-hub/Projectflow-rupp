'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'
import { CONTENT_TYPES, FACULTY_ROLE_LABEL } from '@/lib/constants'
import { useFetch } from '@/hooks/use-fetch'
import { BlockTable, BlockTabs, DateRow, Empty, Field, Loading, PageBody, PageHeader, Panel, Person, Stat } from '@/components/blocks'
import { ProposalReminderButton } from '@/components/proposal-reminder-button'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { WaitingTime, type Proposal } from '@/components/views/proposals'
import { daysUntil, dueLabel, shortWhen } from '@/lib/dates'
import { LATE_DECISION_DAYS, sortWaitingFirst, waitingDays } from '@/lib/proposal-workflow'

interface UserRow {
  id: string; name: string; email: string; avatar: string | null; role: string
  title: string | null; departmentId: string | null; supervisorId?: string | null; removedAt: string | null
}
interface Faculty { id: string; name: string; studentCount: number; projectCount: number; publicationCount: number }
interface ProjectRow { id: string; title: string; status: string; deadline: string; supervisorName: string }

const ROLE_LABELS: Record<string, string> = { STUDENT: 'Student', FACULTY: FACULTY_ROLE_LABEL, SUPERVISOR: 'Supervisor', ADMIN: 'Admin' }

async function request(url: string, method: string, body: object) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json?.error)
}
const failed = (title: string, err: unknown) => toast.error(title, { description: err instanceof Error ? err.message : undefined })

/* ---------- Add or edit a user ---------- */

/** With `person` it edits that account, without it makes a new one. */
function UserDialog({ person, onClose, onSaved, onRemove }: { person?: UserRow; onClose: () => void; onSaved?: () => void; onRemove?: () => void }) {
  const { user, setUser } = useAppStore()
  const own = !!person && person.id === user?.id
  const { data } = useFetch<{ items: Faculty[] }>('/api/departments')
  const [form, setForm] = React.useState({
    name: person?.name ?? '', email: person?.email ?? '', role: person?.role ?? 'STUDENT',
    departmentId: person?.departmentId ?? '', title: person?.title ?? '', password: '',
  })
  const [errors, setErrors] = React.useState<{ name?: string; email?: string; password?: string }>({})
  const [saving, setSaving] = React.useState(false)
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }))

  async function save() {
    const found = {
      name: form.name.trim().length < 2 ? 'Write the full name' : undefined,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) ? undefined : 'Write a correct email address',
      password: form.password && form.password.trim().length < 6 ? 'Use at least 6 letters or numbers' : undefined,
    }
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    setSaving(true)
    try {
      const name = form.name.trim()
      const email = form.email.trim().toLowerCase()
      const title = form.title.trim()
      const password = form.password.trim() || undefined
      if (person) {
        await request(`/api/users/${person.id}`, 'PATCH', {
          name, email, title: title || null, departmentId: form.departmentId || null, password,
          role: form.role === person.role ? undefined : form.role,
        })
        if (own && user) setUser({ ...user, name, email, title, departmentId: form.departmentId })
      } else {
        await request('/api/users', 'POST', { name, email, role: form.role, departmentId: form.departmentId || undefined, title: title || undefined, password })
      }
      toast.success(person ? `Saved for ${name}` : `${name} is added`)
      onSaved?.()
      onClose()
    } catch (err) {
      failed(person ? 'Could not save the changes' : 'Could not add this person', err)
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{person ? 'Edit user' : 'Add user'}</DialogTitle>
          <DialogDescription>{person ? `Change the account of ${person.name}.` : 'Make an account for a student, supervisor, lecturer or admin.'}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="au-name" label="Full name" error={errors.name}><Input id="au-name" value={form.name} onChange={(e) => set('name', e.target.value)} aria-invalid={!!errors.name} /></Field>
          <Field id="au-email" label="Email" error={errors.email}><Input id="au-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} aria-invalid={!!errors.email} /></Field>
          <Field id="au-role" label="Role" hint={own ? 'You cannot change your own role.' : undefined}>
            <Select value={form.role} onValueChange={(v) => set('role', v)} disabled={own}>
              <SelectTrigger id="au-role" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(ROLE_LABELS).map(([id, label]) => <SelectItem key={id} value={id}>{label}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field id="au-dept" label="Faculty">
            <Select value={form.departmentId || '__none'} onValueChange={(v) => set('departmentId', v === '__none' ? '' : v)}>
              <SelectTrigger id="au-dept" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">None</SelectItem>
                {(data?.items ?? []).map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field id="au-title" label="Year or job title (optional)"><Input id="au-title" value={form.title} onChange={(e) => set('title', e.target.value)} /></Field>
          {!own && <Field
            id="au-password"
            label={person ? 'New password (optional)' : 'First password (optional)'}
            error={errors.password}
            hint={person ? 'Leave this empty to keep the password.' : 'Without a password this person cannot sign in. Lecturers cannot sign in.'}
          >
            <Input id="au-password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} aria-invalid={!!errors.password} />
          </Field>}
        </div>
        <DialogFooter>
          {person && !own && <button type="button" className="link min-h-11 sm:mr-auto" onClick={onRemove} disabled={saving}>Remove user</button>}
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{person ? (saving ? 'Saving…' : 'Save') : saving ? 'Adding…' : 'Add user'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Remove a user ---------- */

const countOf = (n: number, one: string, many: string) => (n === 0 ? [] : [`${n} ${n === 1 ? one : many}`])

function RemoveUserDialog({ person, onClose, onRemoved }: { person: UserRow; onClose: () => void; onRemoved: () => void }) {
  const work = useFetch<{ students: number; projects: number; proposals: number }>(`/api/users/${person.id}/work`)
  const supervisors = useFetch<{ items: UserRow[] }>('/api/users?role=SUPERVISOR&limit=100')
  const [giveTo, setGiveTo] = React.useState('')
  const [saving, setSaving] = React.useState(false)
  const open = work.data
    ? [...countOf(work.data.students, 'student', 'students'), ...countOf(work.data.projects, 'unfinished project', 'unfinished projects'), ...countOf(work.data.proposals, 'open proposal', 'open proposals')]
    : []
  const others = (supervisors.data?.items ?? []).filter((s) => s.id !== person.id)

  async function remove() {
    setSaving(true)
    try {
      await request(`/api/users/${person.id}`, 'DELETE', { giveTo: giveTo || undefined })
      toast.success(`${person.name} is removed`)
      onRemoved()
      onClose()
    } catch (err) {
      failed('Could not remove this person', err)
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && !saving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {person.name}?</DialogTitle>
          <DialogDescription>
            They can no longer sign in, and they disappear from the lists. Their past work stays. You can restore them later.
          </DialogDescription>
        </DialogHeader>
        {work.error || supervisors.error ? (
          <Empty title="We could not check their work" action={<Button onClick={() => { work.refetch(); supervisors.refetch() }}>Try again</Button>} />
        ) : !work.data || !supervisors.data ? (
          <Loading rows={1} />
        ) : open.length > 0 && (
          <Field
            id="ru-give"
            label="Who takes over?"
            hint={others.length === 0 ? 'Add another supervisor first.' : 'Restoring this person later does not give the work back.'}
          >
            <p className="text-[17px]">{person.name} still has {open.join(', ').replace(/, ([^,]*)$/, ' and $1')}. Another supervisor gets all of it.</p>
            <Select value={giveTo} onValueChange={setGiveTo} disabled={others.length === 0}>
              <SelectTrigger id="ru-give" className="w-full"><SelectValue placeholder="Choose a supervisor" /></SelectTrigger>
              <SelectContent>{others.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={remove} disabled={saving || !work.data || (open.length > 0 && !giveTo)}>{saving ? 'Removing…' : 'Remove user'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Publish news ---------- */

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

function AddNewsDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { user } = useAppStore()
  const [form, setForm] = React.useState({ type: 'NEWS', title: '', slug: '', excerpt: '', body: '', coverImage: '', category: '' })
  const [featured, setFeatured] = React.useState(false)
  const [errors, setErrors] = React.useState<Partial<Record<keyof typeof form, string>>>({})
  const [saving, setSaving] = React.useState(false)
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }))
  // Follows the title until somebody writes their own.
  const slug = form.slug || slugify(form.title)

  async function save() {
    const found = {
      title: form.title.trim() ? undefined : 'Write a title',
      slug: slug ? undefined : 'Write a short name for the link, in English letters',
      excerpt: form.excerpt.trim().length < 10 ? 'Write at least 10 letters' : undefined,
      body: form.body.trim().length < 20 ? 'Write at least 20 letters' : undefined,
      coverImage: /^https?:\/\//i.test(form.coverImage.trim()) ? undefined : 'Paste a link that starts with http',
    }
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    setSaving(true)
    try {
      await request('/api/contents', 'POST', {
        type: form.type,
        title: form.title.trim(),
        slug: slug.trim(),
        excerpt: form.excerpt.trim(),
        body: form.body.trim(),
        coverImage: form.coverImage.trim(),
        authorName: user?.name ?? 'RUPP',
        category: form.category.trim() || undefined,
        featured,
      })
      toast.success('Published')
      onCreated()
      onClose()
    } catch (err) {
      failed('Could not publish this', err)
      setSaving(false)
    }
  }

  const input = (key: keyof typeof form) => ({ id: `ac-${key}`, value: form[key], 'aria-invalid': !!errors[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(key, e.target.value) })

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Write news</DialogTitle>
          <DialogDescription>Everybody can read it as soon as you publish it, also without an account.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="ac-type" label="Kind">
            <Select value={form.type} onValueChange={(v) => set('type', v)}>
              <SelectTrigger id="ac-type" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{CONTENT_TYPES.map((c) => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field id="ac-category" label="Subject (optional)"><Input {...input('category')} /></Field>
        </div>
        <Field id="ac-title" label="Title" error={errors.title}><Input {...input('title')} /></Field>
        <Field id="ac-excerpt" label="Short text for the list" error={errors.excerpt}><Textarea {...input('excerpt')} rows={2} /></Field>
        <Field id="ac-body" label="Full text" error={errors.body} hint="Leave an empty line between paragraphs. Start a line with ## for a heading."><Textarea {...input('body')} rows={7} /></Field>
        <Field id="ac-coverImage" label="Link to a picture" error={errors.coverImage}><Input {...input('coverImage')} /></Field>
        <Field id="ac-slug" label="Short name for the link" error={errors.slug}><Input {...input('slug')} value={slug} /></Field>
        <div className="flex items-center gap-3">
          <Checkbox id="ac-featured" checked={featured} onCheckedChange={(v) => setFeatured(v === true)} />
          <Label htmlFor="ac-featured">Show it on the home page</Label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? 'Publishing…' : 'Publish'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Dashboard ---------- */

function Dashboard() {
  const { navigate } = useAppStore()
  const [adding, setAdding] = React.useState(false)
  const projects = useFetch<{ items: ProjectRow[] }>('/api/projects?limit=100')
  const proposals = useFetch<{ items: Proposal[] }>('/api/proposals?stage=SUPERVISOR_REVIEW')
  const supervisors = useFetch<{ items: UserRow[] }>('/api/users?role=SUPERVISOR&limit=100')
  const students = useFetch<{ items: UserRow[] }>('/api/users?role=STUDENT&limit=100')

  const running = (projects.data?.items ?? []).filter((p) => p.status !== 'COMPLETED').sort((a, b) => +new Date(a.deadline) - +new Date(b.deadline))
  const behind = running.filter((p) => daysUntil(p.deadline) < 0)
  const next = running.filter((p) => daysUntil(p.deadline) >= 0).slice(0, 4)
  const waiting = sortWaitingFirst(proposals.data?.items ?? [])
  const late = waiting.filter((p) => waitingDays(p) >= LATE_DECISION_DAYS)
  const load = (supervisors.data?.items ?? [])
    .map((s) => ({ ...s, count: (students.data?.items ?? []).filter((x) => x.supervisorId === s.id).length }))
    .sort((a, b) => b.count - a.count)
  const most = Math.max(1, ...load.map((s) => s.count))
  const problem = projects.error || proposals.error || supervisors.error || students.error

  return (
    <>
      <PageHeader title="Dashboard" subtitle={format(new Date(), 'EEEE d MMMM yyyy')} actions={<Button onClick={() => setAdding(true)}>Add user</Button>} />
      <PageBody>
        {problem ? (
          <Empty title="We could not load the dashboard" action={<Button onClick={() => { projects.refetch(); proposals.refetch(); supervisors.refetch(); students.refetch() }}>Try again</Button>} />
        ) : !projects.data || !proposals.data ? (
          <Loading rows={5} />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              <Stat number={projects.data.items.length} label="Projects" onClick={() => navigate('projects')} />
              <Stat number={waiting.length} label="Proposals waiting" onClick={() => navigate('proposals')} />
              <Stat number={late.length} label="Decisions that are late" onClick={() => navigate('proposals')} />
              <Stat number={behind.length} label="Projects behind" onClick={() => navigate('projects')} />
            </div>
              <Panel title="Late decisions" action={<button className="link min-h-11" onClick={() => navigate('proposals')}>See all proposals</button>}>
                {late.length === 0 ? (
                  <p className="text-[17px]">No proposal has waited {LATE_DECISION_DAYS} days or more.</p>
                ) : (
                  <>
                    <p className="text-[17px]">These proposals have waited {LATE_DECISION_DAYS} days or more. You can remind the supervisor.</p>
                    <BlockTable
                      columns={[{ label: 'Project', width: '2fr' }, { label: 'Supervisor', width: '1.3fr' }, { label: 'Waiting', width: '120px' }, { label: '', width: '160px' }]}
                      rows={late.slice(0, 6).map((p) => ({
                        key: p.id,
                        cells: [
                          <button key="t" className="text-left font-bold hover:underline" onClick={() => navigate('proposal-detail', { id: p.id })}>{p.title}</button>,
                          p.supervisorName ?? 'Nobody yet',
                          <WaitingTime key="w" proposal={p} />,
                          <ProposalReminderButton key="r" proposalId={p.id} />,
                        ],
                      }))}
                    />
                  </>
                )}
              </Panel>
              <div className="grid items-start gap-6 xl:grid-cols-2">
                <Panel title="Next deadlines">
                  {next.length === 0 && <p className="text-[17px]">No project has a deadline coming up.</p>}
                  {next.map((p) => (
                    <DateRow key={p.id} date={p.deadline} title={p.title} detail={`${dueLabel(p.deadline)}, ${p.supervisorName}`} action="" onClick={() => navigate('project-detail', { id: p.id })} />
                  ))}
                </Panel>
                <Panel title="Students per supervisor" action={<button className="link min-h-11" onClick={() => navigate('admin', { tab: 'supervisors' })}>Change</button>}>
                  {load.slice(0, 8).map((s) => (
                    <div key={s.id} className="flex flex-col gap-1">
                      <div className="flex justify-between gap-3 text-[17px]"><span className="font-bold">{s.name}</span><span>{s.count}</span></div>
                      <div aria-hidden className="h-5 border-3 border-foreground"><div className="h-full bg-accent" style={{ width: `${(s.count / most) * 100}%` }} /></div>
                    </div>
                  ))}
                </Panel>
              </div>
          </>
        )}
      </PageBody>
      {adding && <UserDialog onClose={() => setAdding(false)} onSaved={students.refetch} />}
    </>
  )
}

/* ---------- Users ---------- */

const USER_TABS = [
  { value: 'STUDENT', label: 'Students' },
  { value: 'SUPERVISOR', label: 'Supervisors' },
  { value: 'FACULTY', label: `${FACULTY_ROLE_LABEL}s` },
  { value: 'ADMIN', label: 'Admins' },
  { value: 'REMOVED', label: 'Removed' },
]

function RestoreButton({ person, onRestored }: { person: UserRow; onRestored: () => void }) {
  const [saving, setSaving] = React.useState(false)
  async function restore() {
    setSaving(true)
    try {
      await request(`/api/users/${person.id}/restore`, 'POST', {})
      toast.success(`${person.name} is restored`)
      onRestored()
    } catch (err) {
      failed('Could not restore this person', err)
      setSaving(false)
    }
  }
  return <Button size="sm" onClick={restore} disabled={saving}>{saving ? 'Restoring…' : 'Restore'}</Button>
}

function UsersScreen() {
  const { navigate } = useAppStore()
  const [role, setRole] = React.useState('STUDENT')
  const [search, setSearch] = React.useState('')
  const [adding, setAdding] = React.useState(false)
  const [editing, setEditing] = React.useState<UserRow | null>(null)
  const [removing, setRemoving] = React.useState<UserRow | null>(null)
  const removed = role === 'REMOVED'
  const url = `/api/users?${removed ? 'removed=true' : `role=${role}`}&limit=100`
  const { data, loading, error, refetch } = useFetch<{ items: UserRow[] }>(url, [url])
  const q = search.trim().toLowerCase()
  const items = (data?.items ?? []).filter((u) => (removed ? !!u.removedAt : u.role === role && !u.removedAt) && (!q || `${u.name} ${u.email}`.toLowerCase().includes(q)))

  return (
    <>
      <PageHeader title="Users" subtitle="Everybody with an account" actions={<Button onClick={() => setAdding(true)}>Add user</Button>} />
      <PageBody>
        <div className="flex flex-col gap-4">
          <BlockTabs label="Show" value={role} onChange={setRole} options={USER_TABS} />
          <Input className="md:max-w-[360px]" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a person" aria-label="Find a person" />
        </div>
        {error ? (
          <Empty title="We could not load the users" action={<Button onClick={refetch}>Try again</Button>} />
        ) : loading ? (
          <Loading rows={5} />
        ) : items.length === 0 ? (
          <Empty title={removed && !q ? 'Nobody is removed' : 'Nobody found'} />
        ) : (
          <BlockTable
            columns={[{ label: 'Name', width: '2fr' }, { label: 'Email', width: '2fr' }, { label: removed ? 'Removed' : 'Faculty' }, { label: '', width: '190px' }]}
            rows={items.map((u) => ({
              key: u.id,
              cells: [
                <Person key="n" name={u.name} avatar={u.avatar} detail={removed ? ROLE_LABELS[u.role] : u.title} />,
                <span key="e" className="break-all">{u.email}</span>,
                u.removedAt ? format(new Date(u.removedAt), 'd MMM yyyy') : u.departmentId?.toUpperCase() ?? 'None',
                <div key="o" className="flex flex-wrap gap-3">
                  <Button size="sm" variant="outline" aria-label={`Open ${u.name}`} onClick={() => navigate('student-profile', { id: u.id })}>Open</Button>
                  {removed
                    ? <RestoreButton person={u} onRestored={refetch} />
                    : <Button size="sm" variant="outline" aria-label={`Edit ${u.name}`} onClick={() => setEditing(u)}>Edit</Button>}
                </div>,
              ],
            }))}
          />
        )}
      </PageBody>
      {adding && <UserDialog onClose={() => setAdding(false)} onSaved={refetch} />}
      {editing && <UserDialog person={editing} onClose={() => setEditing(null)} onSaved={refetch} onRemove={() => { setRemoving(editing); setEditing(null) }} />}
      {removing && <RemoveUserDialog person={removing} onClose={() => setRemoving(null)} onRemoved={refetch} />}
    </>
  )
}

/* ---------- Supervisors ---------- */

function SupervisorSelect({ student, supervisors, onChanged }: { student: UserRow; supervisors: UserRow[]; onChanged: () => void }) {
  const [saving, setSaving] = React.useState(false)
  async function assign(value: string) {
    setSaving(true)
    try {
      await request(`/api/users/${student.id}`, 'PATCH', { supervisorId: value === '__none' ? null : value })
      toast.success(`Saved for ${student.name}`)
      onChanged()
    } catch (err) {
      failed('Could not change the supervisor', err)
    } finally {
      setSaving(false)
    }
  }
  return (
    <Select value={student.supervisorId || '__none'} onValueChange={assign} disabled={saving}>
      <SelectTrigger className="w-full" aria-label={`Supervisor of ${student.name}`}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="__none">Nobody yet</SelectItem>
        {supervisors.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

function SupervisorsScreen() {
  const students = useFetch<{ items: UserRow[] }>('/api/users?role=STUDENT&limit=100')
  const supervisors = useFetch<{ items: UserRow[] }>('/api/users?role=SUPERVISOR&limit=100')
  const [only, setOnly] = React.useState<'ALL' | 'NONE'>('ALL')
  const all = students.data?.items ?? []
  const without = all.filter((s) => !s.supervisorId)
  const shown = only === 'NONE' ? without : all

  return (
    <>
      <PageHeader title="Supervisors" subtitle="Choose who supervises each student" />
      <PageBody>
        {students.error || supervisors.error ? (
          <Empty title="We could not load the students" action={<Button onClick={() => { students.refetch(); supervisors.refetch() }}>Try again</Button>} />
        ) : !students.data || !supervisors.data ? (
          <Loading rows={5} />
        ) : (
          <>
            <BlockTabs label="Show students" value={only} onChange={setOnly} options={[{ value: 'ALL', label: 'All students', count: all.length }, { value: 'NONE', label: 'Without a supervisor', count: without.length }]} />
            {shown.length === 0 ? (
              <Empty title={only === 'NONE' ? 'Every student has a supervisor' : 'No students yet'} />
            ) : (
              <BlockTable
                columns={[{ label: 'Student', width: '3fr' }, { label: 'Supervisor', width: '2fr' }]}
                rows={shown.map((s) => ({
                  key: s.id,
                  cells: [
                    <Person key="s" name={s.name} avatar={s.avatar} detail={s.email} />,
                    <SupervisorSelect key="v" student={s} supervisors={supervisors.data!.items} onChanged={students.refetch} />,
                  ],
                }))}
              />
            )}
          </>
        )}
      </PageBody>
    </>
  )
}

/* ---------- Faculties and news ---------- */

function FacultiesScreen() {
  const { navigate } = useAppStore()
  const { data, error, refetch } = useFetch<{ items: Faculty[] }>('/api/departments')
  return (
    <>
      <PageHeader title="Faculties" subtitle="All faculties and departments in ProjectFlow" />
      <PageBody>
        {error ? (
          <Empty title="We could not load the faculties" action={<Button onClick={refetch}>Try again</Button>} />
        ) : !data ? (
          <Loading rows={5} />
        ) : (
          <BlockTable
            columns={[{ label: 'Faculty', width: '3fr' }, { label: 'Students' }, { label: 'Projects' }, { label: 'Publications' }, { label: '', width: '100px' }]}
            rows={data.items.map((d) => ({
              key: d.id,
              cells: [
                <span key="n" className="font-bold">{d.name}</span>,
                ...([['students', d.studentCount], ['projects', d.projectCount], ['publications', d.publicationCount]] as const).map(([word, n]) => (
                  <span key={word}>{n.toLocaleString('en-GB')}<span className="lg:hidden"> {word}</span></span>
                )),
                <Button key="o" size="sm" variant="outline" onClick={() => navigate('department-detail', { id: d.id })}>Open</Button>,
              ],
            }))}
          />
        )}
      </PageBody>
    </>
  )
}

function NewsScreen() {
  const { navigate } = useAppStore()
  const { data, error, refetch } = useFetch<{ items: { id: string; title: string; type: string; createdAt: string }[] }>('/api/contents?limit=100')
  const [writing, setWriting] = React.useState(false)
  return (
    <>
      <PageHeader title="News" subtitle="Stories and notices that everybody can read" actions={<Button onClick={() => setWriting(true)}>Write news</Button>} />
      <PageBody>
        {error ? (
          <Empty title="We could not load the news" action={<Button onClick={refetch}>Try again</Button>} />
        ) : !data ? (
          <Loading rows={5} />
        ) : data.items.length === 0 ? (
          <Empty title="No news yet" action={<Button onClick={() => setWriting(true)}>Write news</Button>} />
        ) : (
          <BlockTable
            columns={[{ label: 'Title', width: '3fr' }, { label: 'Kind' }, { label: 'Published' }, { label: '', width: '100px' }]}
            rows={data.items.map((n) => ({
              key: n.id,
              cells: [
                <span key="t" className="font-bold">{n.title}</span>,
                CONTENT_TYPES.find((c) => c.id === n.type)?.label ?? n.type,
                shortWhen(n.createdAt),
                <Button key="o" size="sm" variant="outline" onClick={() => navigate('news-detail', { id: n.id })}>Open</Button>,
              ],
            }))}
          />
        )}
      </PageBody>
      {writing && <AddNewsDialog onClose={() => setWriting(false)} onCreated={refetch} />}
    </>
  )
}

const SCREENS: Record<string, React.ComponentType> = {
  users: UsersScreen,
  supervisors: SupervisorsScreen,
  faculties: FacultiesScreen,
  content: NewsScreen,
}

/** The admin menu opens these with a `tab`; without one it is the dashboard. */
export function AdminView() {
  const tab = useAppStore((s) => s.params.tab)
  const Screen = (typeof tab === 'string' && SCREENS[tab]) || Dashboard
  return <Screen />
}
