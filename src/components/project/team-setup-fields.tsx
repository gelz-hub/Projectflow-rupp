'use client'

import * as React from 'react'
import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useFetch } from '@/hooks/use-fetch'
import { cn } from '@/lib/utils'
import type { Member, ScoringMode, TeamType } from '@/lib/scoring'

export interface TeamDraft {
  teamType: TeamType | null
  scoringMode: ScoringMode | null
  members: Member[]
}

/** The request body for a team choice. A solo project keeps only its first student. */
export function teamPayload(draft: TeamDraft) {
  const members = draft.teamType === 'SOLO' ? draft.members.slice(0, 1) : draft.members
  return { teamType: draft.teamType, scoringMode: draft.scoringMode, memberIds: members.map((m) => m.id) }
}

/** A large radio button with a title and one line of explanation. */
export function ChoiceCard({
  name, checked, onSelect, title, description,
}: {
  name: string
  checked: boolean
  onSelect: () => void
  title: string
  description: string
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors focus-within:ring-2 focus-within:ring-ring',
        checked ? 'border-primary bg-primary/10' : 'hover:bg-muted/50'
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="mt-0.5 size-4 accent-primary" />
      <span className="min-w-0">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
    </label>
  )
}

export function ScoringModeFields({ value, onChange }: { value: ScoringMode | null; onChange: (mode: ScoringMode) => void }) {
  const name = React.useId()
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <ChoiceCard name={name} checked={value === 'SHARED'} onSelect={() => onChange('SHARED')} title="One score for the team" description="Everybody gets the same score" />
      <ChoiceCard name={name} checked={value === 'INDIVIDUAL'} onSelect={() => onChange('INDIVIDUAL')} title="A score for each student" description="You can score each person differently" />
    </div>
  )
}

/** Solo or team, the students, and how a team is scored. */
export function TeamSetupFields({
  value, onChange, owner,
}: {
  value: TeamDraft
  onChange: (next: TeamDraft) => void
  /** The student who wrote the proposal. They can't be taken off the project. */
  owner?: Member
}) {
  const name = React.useId()
  const [search, setSearch] = React.useState('')
  const [query, setQuery] = React.useState('')
  React.useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 250)
    return () => clearTimeout(timer)
  }, [search])

  const picking = value.teamType === 'TEAM' || (value.teamType === 'SOLO' && !owner)
  const url = picking ? `/api/users?role=STUDENT&limit=100&q=${encodeURIComponent(query)}` : null
  const { data, loading, error } = useFetch<{ items: Member[] }>(url, [url])

  const solo = value.teamType === 'SOLO'
  const members = solo ? value.members.slice(0, 1) : value.members
  const selected = new Set(members.map((m) => m.id))

  function toggle(student: Member) {
    if (student.id === owner?.id) return
    const picked = { id: student.id, name: student.name, avatar: student.avatar }
    if (solo) onChange({ ...value, members: [picked] })
    else if (selected.has(student.id)) onChange({ ...value, members: value.members.filter((m) => m.id !== student.id) })
    else onChange({ ...value, members: [...value.members, picked] })
  }

  return (
    <div className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Who works on it?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <ChoiceCard name={name} checked={solo} onSelect={() => onChange({ ...value, teamType: 'SOLO' })} title="Solo" description={owner ? `${owner.name} works alone` : 'One student works alone'} />
          <ChoiceCard name={name} checked={value.teamType === 'TEAM'} onSelect={() => onChange({ ...value, teamType: 'TEAM' })} title="Team" description="Two or more students" />
        </div>
      </fieldset>

      {picking && (
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">{solo ? 'Student' : `Team members (${members.length})`}</legend>
          {members.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {members.map((m) => (
                <li key={m.id} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs">
                  {m.name}
                  {!solo && m.id !== owner?.id && (
                    <button type="button" onClick={() => toggle(m)} aria-label={`Remove ${m.name}`} className="rounded-full hover:text-destructive">
                      <X className="size-3" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search students" aria-label="Search students" className="pl-8" />
          </div>
          <div className="max-h-44 divide-y overflow-y-auto rounded-md border">
            {error ? (
              <p className="p-3 text-xs text-destructive">Couldn&apos;t load the students. Close this and try again.</p>
            ) : !data && loading ? (
              <p className="p-3 text-xs text-muted-foreground">Loading students…</p>
            ) : (data?.items.length ?? 0) === 0 ? (
              <p className="p-3 text-xs text-muted-foreground">No students found</p>
            ) : (
              data!.items.map((s) => (
                <label key={s.id} className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm hover:bg-muted/50">
                  <input
                    type={solo ? 'radio' : 'checkbox'}
                    name={solo ? `${name}-student` : undefined}
                    checked={selected.has(s.id)}
                    disabled={s.id === owner?.id}
                    onChange={() => toggle(s)}
                    className="size-4 accent-primary"
                  />
                  <span className="truncate">{s.name}</span>
                  {s.id === owner?.id && <span className="ml-auto text-xs text-muted-foreground">Wrote the proposal</span>}
                </label>
              ))
            )}
          </div>
        </fieldset>
      )}

      {value.teamType === 'TEAM' && (
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">How will you score the team?</legend>
          <ScoringModeFields value={value.scoringMode} onChange={(scoringMode) => onChange({ ...value, scoringMode })} />
        </fieldset>
      )}
    </div>
  )
}
