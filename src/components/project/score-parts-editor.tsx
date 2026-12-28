'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MAX_SCORE_PARTS, type ScorePart } from '@/lib/scoring'

/** A part while it is being edited: the points stay text until they are saved. */
export interface PartDraft {
  id: string
  label: string
  maxPoints: string
}

export const toPartDrafts = (parts: ScorePart[]): PartDraft[] => parts.map((p) => ({ ...p, maxPoints: String(p.maxPoints) }))

/** The supervisor's own list of parts, and how many points each is worth. */
export function ScorePartsEditor({ value, onChange }: { value: PartDraft[]; onChange: (next: PartDraft[]) => void }) {
  const update = (id: string, patch: Partial<PartDraft>) => onChange(value.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  const add = () => onChange([...value, { id: `part-${Math.random().toString(36).slice(2, 10)}`, label: '', maxPoints: '' }])

  return (
    <div className="flex flex-col gap-3">
      <div className="hidden grid-cols-[1fr_7rem_6rem] gap-3 text-[15px] font-bold sm:grid" aria-hidden>
        <span>Part</span>
        <span>Points</span>
      </div>
      <ul className="flex flex-col gap-3">
        {value.map((p, i) => (
          <li key={p.id} className="grid grid-cols-[1fr_6rem] items-center gap-3 sm:grid-cols-[1fr_7rem_6rem]">
            <Input value={p.label} maxLength={60} onChange={(e) => update(p.id, { label: e.target.value })} placeholder="Name of the part" aria-label={`Name of part ${i + 1}`} />
            <Input type="number" inputMode="decimal" min={0} step={0.5} value={p.maxPoints} onChange={(e) => update(p.id, { maxPoints: e.target.value })} aria-label={`Points for ${p.label || `part ${i + 1}`}`} />
            {value.length > 1 && (
              <button type="button" className="link min-h-11 w-fit" onClick={() => onChange(value.filter((x) => x.id !== p.id))} aria-label={`Remove ${p.label || `part ${i + 1}`}`}>Remove</button>
            )}
          </li>
        ))}
      </ul>
      <Button type="button" variant="outline" size="sm" className="w-fit" onClick={add} disabled={value.length >= MAX_SCORE_PARTS}>Add a part</Button>
    </div>
  )
}
