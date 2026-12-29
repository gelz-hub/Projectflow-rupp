'use client'

import * as React from 'react'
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

/** A square that fills with black when chosen. */
const PICK = 'size-5 shrink-0 cursor-pointer appearance-none border-3 border-foreground bg-background outline-none checked:bg-primary disabled:cursor-not-allowed'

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
        'flex cursor-pointer items-start gap-3 border-3 border-foreground p-4 focus-within:shadow-[0_0_0_3px_#ffffff,0_0_0_6px_#111111]',
        checked ? 'bg-accent text-accent-foreground' : 'bg-background hover:underline'
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onSelect} className={cn(PICK, 'mt-0.5')} />
      <span className="min-w-0">
        <span className="block text-[17px] leading-[1.3] font-bold">{title}</span>
        <span className="block text-[15px]">{description}</span>
      </span>
    </label>
  )
}

export function ScoringModeFields({ value, onChange }: { value: ScoringMode | null; onChange: (mode: ScoringMode) => void }) {
  const name = React.useId()
  return (
    <div className="grid gap-3 sm:grid-cols-2">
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
    <div className="flex flex-col gap-6">
      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="mb-3 text-[17px] font-bold">Who works on it?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <ChoiceCard name={name} checked={solo} onSelect={() => onChange({ ...value, teamType: 'SOLO' })} title="Solo" description={owner ? `${owner.name} works alone` : 'One student works alone'} />
          <ChoiceCard name={name} checked={value.teamType === 'TEAM'} onSelect={() => onChange({ ...value, teamType: 'TEAM' })} title="Team" description={value.members.length > 1 ? value.members.map((m) => m.name).join(', ') : 'Two or more students'} />
        </div>
      </fieldset>

      {picking && (
        <fieldset className="flex min-w-0 flex-col gap-3">
          <legend className="mb-3 text-[17px] font-bold">{solo ? 'Student' : `Team members (${members.length})`}</legend>
          {members.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {members.map((m) => (
                <li key={m.id} className="flex min-h-11 items-center gap-3 border-3 border-foreground bg-accent px-3 text-[15px] font-bold text-accent-foreground">
                  {m.name}
                  {!solo && m.id !== owner?.id && (
                    <button type="button" onClick={() => toggle(m)} aria-label={`Remove ${m.name}`} className="link min-h-11 text-[15px]">Remove</button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a student" aria-label="Find a student" />
          <div className="max-h-60 divide-y-3 divide-foreground overflow-y-auto border-3 border-foreground">
            {error ? (
              <p className="p-4 text-[17px]">Couldn&apos;t load the students. Close this and try again.</p>
            ) : !data && loading ? (
              <p className="p-4 text-[17px]">Loading students…</p>
            ) : (data?.items.length ?? 0) === 0 ? (
              <p className="p-4 text-[17px]">No students found</p>
            ) : (
              data!.items.map((s) => (
                <label key={s.id} className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2 text-[17px] focus-within:underline hover:bg-accent">
                  <input
                    type={solo ? 'radio' : 'checkbox'}
                    name={solo ? `${name}-student` : undefined}
                    checked={selected.has(s.id)}
                    disabled={s.id === owner?.id}
                    onChange={() => toggle(s)}
                    className={PICK}
                  />
                  <span className="min-w-0 break-words">{s.name}</span>
                  {s.id === owner?.id && <span className="ml-auto text-[15px]">Wrote the proposal</span>}
                </label>
              ))
            )}
          </div>
        </fieldset>
      )}

      {value.teamType === 'TEAM' && (
        <fieldset className="flex min-w-0 flex-col gap-3">
          <legend className="mb-3 text-[17px] font-bold">How will you score the team?</legend>
          <ScoringModeFields value={value.scoringMode} onChange={(scoringMode) => onChange({ ...value, scoringMode })} />
        </fieldset>
      )}
    </div>
  )
}
