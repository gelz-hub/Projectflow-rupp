'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'

export interface PickedPerson { id: string; name: string }
interface UserItem extends PickedPerson { role: string }

const ROLE_WORD: Record<string, string> = { STUDENT: 'Student', SUPERVISOR: 'Supervisor', ADMIN: 'Admin' }

/** Choose other people, for a meeting or a team. You are never in the list yourself. */
export function PeoplePicker({ value, onChange, label = 'Who joins?' }: { value: PickedPerson[]; onChange: (next: PickedPerson[]) => void; label?: string }) {
  const { user } = useAppStore()
  const [search, setSearch] = React.useState('')
  const [query, setQuery] = React.useState('')
  React.useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250)
    return () => clearTimeout(timer)
  }, [search])

  // Supervisors start with their own students, admins with the supervisors.
  // Students plan with other students, and ask a supervisor for a meeting instead.
  const byName = query && `q=${encodeURIComponent(query)}`
  const filter = user?.role === 'STUDENT'
    ? `role=STUDENT&${byName}`
    : byName || (user?.role === 'SUPERVISOR' ? `role=STUDENT&supervisorId=${user.id}` : 'role=SUPERVISOR')
  const url = `/api/users?limit=100&${filter}`
  const { data, loading, error } = useFetch<{ items: UserItem[] }>(url, [url])
  // Lecturers have no way to sign in, so they cannot be invited.
  const items = (data?.items ?? []).filter((u) => u.id !== user?.id && u.role in ROLE_WORD)

  const chosen = new Set(value.map((p) => p.id))
  const toggle = (p: PickedPerson) =>
    onChange(chosen.has(p.id) ? value.filter((v) => v.id !== p.id) : [...value, { id: p.id, name: p.name }])

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-2 text-[17px] font-bold">{label}</legend>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((p) => (
            <li key={p.id} className="flex min-h-11 items-center gap-3 border-3 border-foreground bg-accent px-3 text-[15px] font-bold text-accent-foreground">
              {p.name}
              <button type="button" onClick={() => toggle(p)} aria-label={`Remove ${p.name}`} className="link min-h-11 text-[15px]">Remove</button>
            </li>
          ))}
        </ul>
      )}
      <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a person by name" aria-label="Find a person by name" />
      <div className="max-h-48 divide-y-3 divide-foreground overflow-y-auto border-3 border-foreground">
        {error ? (
          <p className="p-4 text-[17px]">We could not load the people. Close this and try again.</p>
        ) : !data && loading ? (
          <p className="p-4 text-[17px]">Loading people…</p>
        ) : items.length === 0 ? (
          <p className="p-4 text-[17px]">{query ? 'Nobody found' : 'Write a name to find somebody'}</p>
        ) : (
          items.map((p) => (
            <label key={p.id} className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2 text-[17px]">
              <Checkbox checked={chosen.has(p.id)} onCheckedChange={() => toggle(p)} />
              <span className="min-w-0 flex-1 break-words">{p.name}</span>
              <span className="text-[15px]">{ROLE_WORD[p.role]}</span>
            </label>
          ))
        )}
      </div>
    </fieldset>
  )
}
