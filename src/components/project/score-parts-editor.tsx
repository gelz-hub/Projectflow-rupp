'use client'

import * as React from 'react'
import { Plus, Trash2 } from 'lucide-react'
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
    <div className="space-y-2">
      <div className="grid grid-cols-[1fr_6rem_2.25rem] gap-2 text-xs font-medium text-muted-foreground" aria-hidden>
        <span>Part</span>
        <span>Points</span>
      </div>
      <ul className="space-y-2">
        {value.map((p, i) => (
          <li key={p.id} className="grid grid-cols-[1fr_6rem_2.25rem] gap-2">
            <Input value={p.label} maxLength={60} onChange={(e) => update(p.id, { label: e.target.value })} placeholder="Name of the part" aria-label={`Name of part ${i + 1}`} />
            <Input type="number" inputMode="decimal" min={0} step={0.5} value={p.maxPoints} onChange={(e) => update(p.id, { maxPoints: e.target.value })} aria-label={`Points for ${p.label || `part ${i + 1}`}`} />
            <Button type="button" variant="ghost" size="icon" disabled={value.length === 1} onClick={() => onChange(value.filter((x) => x.id !== p.id))} aria-label={`Remove ${p.label || `part ${i + 1}`}`}>
              <Trash2 className="size-4" />
            </Button>
          </li>
        ))}
      </ul>
      <Button type="button" variant="outline" size="sm" onClick={add} disabled={value.length >= MAX_SCORE_PARTS}>
        <Plus className="size-4" /> Add a part
      </Button>
    </div>
  )
}
