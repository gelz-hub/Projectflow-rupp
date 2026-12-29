'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { uploadFile } from '@/lib/upload-file'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { useMessagePerson } from '@/hooks/use-message-person'
import { FACULTY_ROLE_LABEL } from '@/lib/constants'
import { DateRow, Empty, Field, Loading, PageBody, PageHeader, Panel, Person, initials } from '@/components/blocks'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { dueLabel } from '@/lib/dates'
import { cn, parseJson } from '@/lib/utils'

interface Profile {
  id: string; name: string; email: string; avatar: string | null; role: string; title: string | null
  bio: string | null; departmentId: string | null; location: string | null
  github: string | null; linkedin: string | null; portfolio: string | null
  skills: string | null; languages: string | null; removedAt: string | null
}
interface ProjectItem { id: string; title: string; status: string; deadline: string; supervisorName: string; teamType: string; teamMembers: string | null }
interface ProfileData {
  item: Profile
  projects: ProjectItem[]
  supervisor: { id: string; name: string; avatar: string | null; title: string | null } | null
}

type Skill = { name: string; level?: number }

const ROLE_LABEL: Record<string, string> = { STUDENT: 'Student', SUPERVISOR: 'Supervisor', FACULTY: FACULTY_ROLE_LABEL, ADMIN: 'Admin' }

/** Drawn avatars for people who prefer not to use a photo. The people are in public/avatars. */
const PEOPLE = {
  student: {
    Female: ['Long hair', 'Ponytail', 'Graduation cap', 'Headscarf', 'Short hair', 'Pigtails', 'Curly hair and glasses', 'Headphones'],
    Male: ['Short hair', 'Curly hair', 'Graduation cap', 'Glasses', 'Baseball cap', 'Headphones', 'Long hair and beard', 'Shirt and glasses'],
  },
  lecturer: {
    Female: ['Hair in a bun', 'Glasses', 'Wavy hair', 'Headscarf', 'Long hair', 'Headscarf and glasses', 'Short hair and earrings', 'Ponytail and glasses'],
    Male: ['Short hair', 'Glasses', 'Beard', 'Moustache and glasses', 'Beard and glasses', 'Curly hair', 'Bald with beard', 'Bow tie and moustache'],
  },
}
const OTHER_DRAWINGS = [
  { style: 'avataaars', label: 'Cartoon' },
  { style: 'bottts', label: 'Robot' },
  { style: 'identicon', label: 'Pattern' },
  { style: 'pixel-art', label: 'Pixel' },
]

function drawnAvatars(u: { id: string; role: string }) {
  const kind = u.role === 'STUDENT' ? 'student' : 'lecturer'
  const people = Object.entries(PEOPLE[kind]).map(([group, labels]) => ({
    group,
    drawings: labels.map((label, i) => ({ label: `${group}, ${label.toLowerCase()}`, src: `/avatars/${kind}-${group.toLowerCase()}-${i + 1}.svg` })),
  }))
  const others = OTHER_DRAWINGS.map(({ style, label }) => ({ label, src: `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(u.id)}` }))
  return [...people, { group: 'Other', drawings: [{ label: 'Plain person', src: '/avatars/plain.svg' }, ...others] }]
}

// Older accounts store skills as plain strings, newer ones as { name, level }.
const readSkills = (json: string | null): Skill[] =>
  parseJson<(Skill | string)[]>(json, []).map((s) => (typeof s === 'string' ? { name: s } : s)).filter((s) => s.name)
const splitList = (text: string) => [...new Set(text.split(',').map((s) => s.trim()).filter(Boolean))]
const isWebLink = (url: string | null): url is string => !!url && /^https?:\/\//i.test(url)

function subtitleOf(u: Profile) {
  return [ROLE_LABEL[u.role] ?? u.role, u.title, u.departmentId?.toUpperCase()].filter(Boolean).join(', ')
}

/* ---------- Your own profile ---------- */

function OwnProfile({ u, onSaved }: { u: Profile; onSaved: () => void }) {
  const { user, navigate } = useAppStore()
  const skills = readSkills(u.skills)
  const [form, setForm] = React.useState({
    name: u.name,
    title: u.title ?? '',
    bio: u.bio ?? '',
    location: u.location ?? '',
    github: u.github ?? '',
    linkedin: u.linkedin ?? '',
    portfolio: u.portfolio ?? '',
    skills: skills.map((s) => s.name).join(', '),
    languages: parseJson<string[]>(u.languages, []).join(', '),
    avatar: u.avatar ?? '',
  })
  const [saving, setSaving] = React.useState(false)
  const [uploading, setUploading] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))
  const field = (key: keyof typeof form) => ({ id: `pf-${key}`, value: form[key], onChange: set(key) })

  async function save() {
    if (!form.name.trim()) {
      toast.error('Write your name first')
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`/api/users/${u.id}/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          skills: JSON.stringify(splitList(form.skills).map((name) => skills.find((s) => s.name === name) ?? { name })),
          languages: JSON.stringify(splitList(form.languages)),
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error)
      if (user && json.item) {
        useAppStore.setState({ user: { ...user, name: json.item.name, avatar: json.item.avatar, title: json.item.title } })
      }
      toast.success('Changes saved')
      onSaved()
    } catch (err) {
      toast.error('Could not save your changes', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(false)
    }
  }

  async function uploadPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const { url } = await uploadFile(file, { kind: 'PHOTO' })
      setForm((f) => ({ ...f, avatar: url }))
      toast.success('Photo added. Save changes to keep it.')
    } catch (err) {
      toast.error('Could not upload the photo', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <>
      <PageHeader
        title={u.name}
        subtitle={subtitleOf(u)}
        actions={<Button onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>}
      />
      <PageBody>
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Panel title="Your details">
            <div className="grid gap-5 lg:grid-cols-2">
              <Field id="pf-name" label="Name"><Input {...field('name')} autoComplete="name" /></Field>
              <Field id="pf-email" label="Email"><Input id="pf-email" value={u.email} readOnly aria-describedby="pf-email-note" /></Field>
              <Field id="pf-title" label={u.role === 'STUDENT' ? 'Year or class' : 'Job title'}><Input {...field('title')} /></Field>
              <Field id="pf-location" label="Where you are"><Input {...field('location')} /></Field>
            </div>
            <p id="pf-email-note" className="text-[15px]">Only the admin can change your email.</p>
            <Field id="pf-bio" label="About you"><Textarea {...field('bio')} rows={4} /></Field>
            <Field id="pf-skills" label="Skills, with a comma between them"><Input {...field('skills')} /></Field>
            <Field id="pf-languages" label="Programming languages, with a comma between them"><Input {...field('languages')} /></Field>
            <div className="grid gap-5 lg:grid-cols-3">
              <Field id="pf-github" label="GitHub link"><Input {...field('github')} type="url" /></Field>
              <Field id="pf-linkedin" label="LinkedIn link"><Input {...field('linkedin')} type="url" /></Field>
              <Field id="pf-portfolio" label="Your website"><Input {...field('portfolio')} type="url" /></Field>
            </div>
          </Panel>
          <div className="flex flex-col gap-6">
            <Panel title="Photo">
              <Avatar className="size-32 border-6">
                <AvatarImage src={form.avatar || undefined} alt="" />
                <AvatarFallback className="display text-[38px]">{initials(form.name)}</AvatarFallback>
              </Avatar>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadPhoto} />
              <div className="flex flex-wrap items-center gap-5">
                <Button variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()}>{uploading ? 'Uploading…' : 'Upload photo'}</Button>
                {form.avatar && <button className="link min-h-11" onClick={() => setForm((f) => ({ ...f, avatar: '' }))}>Use my initials</button>}
              </div>
              <p className="text-[17px]">Or pick a drawing:</p>
              {drawnAvatars(u).map(({ group, drawings }) => (
                <div key={group} role="group" aria-label={group} className="flex flex-col gap-2">
                  <p className="text-[15px] font-bold">{group}</p>
                  <div className="grid grid-cols-4 gap-2">
                    {drawings.map(({ label, src }) => (
                      <button
                        key={src}
                        type="button"
                        aria-label={label}
                        title={label}
                        aria-pressed={form.avatar === src}
                        onClick={() => setForm((f) => ({ ...f, avatar: src }))}
                        className={cn('border-3 border-foreground p-1 hover:bg-accent', form.avatar === src && 'bg-foreground hover:bg-foreground')}
                      >
                        <img src={src} alt="" className="aspect-square w-full" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </Panel>
            <Panel title="Password">
              <Button variant="outline" className="w-fit" onClick={() => navigate('settings')}>Change password</Button>
            </Panel>
          </div>
        </div>
      </PageBody>
    </>
  )
}

/* ---------- Somebody else's profile ---------- */

function useFollow(profileId: string, followerId: string | undefined) {
  const [following, setFollowing] = React.useState(false)
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => {
    if (!followerId) return
    fetch(`/api/follow/${profileId}?followerId=${followerId}`)
      .then((r) => r.json())
      .then((d) => setFollowing(!!d.isFollowing))
      .catch(() => {})
  }, [profileId, followerId])

  const toggle = async () => {
    setBusy(true)
    try {
      const res = await fetch(`/api/follow/${profileId}${following ? '/unfollow' : ''}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ followerId }),
      })
      if (!res.ok) throw new Error()
      setFollowing(!!(await res.json()).isFollowing)
    } catch {
      toast.error('That did not work. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return { following, busy, toggle }
}

function OtherProfile({ data }: { data: ProfileData }) {
  const { user, navigate } = useAppStore()
  const { messagePerson, opening } = useMessagePerson()
  const { item: u, projects, supervisor } = data
  const follow = useFollow(u.id, user?.id)
  const skills = [...readSkills(u.skills).map((s) => s.name), ...parseJson<string[]>(u.languages, [])]
  const links = [
    { label: 'GitHub', url: u.github },
    { label: 'LinkedIn', url: u.linkedin },
    { label: 'Website', url: u.portfolio },
  ].filter((l) => isWebLink(l.url))

  return (
    <>
      <PageHeader
        title={u.name}
        subtitle={u.removedAt ? 'This person no longer has an account' : subtitleOf(u)}
        actions={
          !u.removedAt && <>
            <Button variant="outline" disabled={follow.busy} aria-pressed={follow.following} onClick={follow.toggle}>{follow.following ? 'Following' : 'Follow'}</Button>
            <Button variant="outline" disabled={opening} onClick={() => messagePerson(u)}>Message</Button>
            {user?.role !== 'ADMIN' && <Button onClick={() => navigate('meetings')}>Plan meeting</Button>}
          </>
        }
      />
      <PageBody>
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-6">
            {u.bio && <p className="body-l max-w-[760px]">{u.bio}</p>}
            <Panel title="Projects">
              {projects.length === 0 && <p className="text-[17px]">No projects yet.</p>}
              {projects.map((p) => (
                <DateRow
                  key={p.id}
                  date={p.deadline}
                  title={p.title}
                  detail={`${p.status === 'COMPLETED' ? 'Finished' : dueLabel(p.deadline)}, ${p.teamType === 'TEAM' ? 'team project' : 'solo project'}`}
                  onClick={() => navigate('project-detail', { id: p.id })}
                />
              ))}
            </Panel>
          </div>
          <div className="flex flex-col gap-6">
            {!u.removedAt && <Panel title="Contact">
              <a className="link inline-flex min-h-11 w-fit max-w-full items-center break-all" href={`mailto:${u.email}`}>{u.email}</a>
              {u.location && <p className="text-[17px]">{u.location}</p>}
              {links.length > 0 && (
                <div className="flex flex-wrap gap-5">
                  {links.map((l) => <a key={l.label} className="link inline-flex min-h-11 items-center" href={l.url!} target="_blank" rel="noreferrer">{l.label}</a>)}
                </div>
              )}
            </Panel>}
            {skills.length > 0 && <Panel title="Skills"><p className="text-[17px]">{skills.join(', ')}</p></Panel>}
            {supervisor && (
              <Panel title="Supervisor">
                <Person name={supervisor.name} avatar={supervisor.avatar} detail={supervisor.title} onClick={() => navigate('student-profile', { id: supervisor.id })} />
              </Panel>
            )}
          </div>
        </div>
      </PageBody>
    </>
  )
}

export function StudentProfileView() {
  const { params, navigate, user } = useAppStore()
  const id = (params.id as string | undefined) ?? user?.id
  const url = id ? `/api/users/${id}` : null
  const { data, loading, error, refetch } = useFetch<ProfileData>(url, [url])

  if (!data || data.item.id !== id) {
    return (
      <>
        <PageHeader title="Profile" />
        <PageBody>
          {loading && !error ? (
            <Loading rows={4} />
          ) : (
            <Empty title="We could not find this person" action={<Button onClick={() => navigate('students')}>See all people</Button>} />
          )}
        </PageBody>
      </>
    )
  }
  return data.item.id === user?.id
    ? <OwnProfile key={data.item.id} u={data.item} onSaved={refetch} />
    : <OtherProfile key={data.item.id} data={data} />
}
