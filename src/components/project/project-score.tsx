'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Empty, Loading, Panel } from '@/components/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { ScorePartsEditor, toPartDrafts, type PartDraft } from '@/components/project/score-parts-editor'
import { ScoringModeFields } from '@/components/project/team-setup-fields'
import { useFetch } from '@/hooks/use-fetch'
import {
  checkScoreParts, effectiveMode, roundPoints, sumMax, sumPoints,
  type Member, type ScoreEntryData, type ScoreResponse, type ScoringMode,
} from '@/lib/scoring'

/** The Score tab: a form for the project's supervisor, a result for everyone else. */
export function ProjectScore({ projectId, onEditTeam }: { projectId: string; onEditTeam: () => void }) {
  const url = `/api/projects/${projectId}/score`
  const { data, error, refetch } = useFetch<ScoreResponse>(url, [url])

  if (error) {
    return (
      <Empty title="We could not load the score" action={<Button onClick={refetch}>Try again</Button>} />
    )
  }
  if (!data) return <Loading />

  if (data.canScore) {
    if (data.members.length === 0) {
      return (
        <Empty
          title="No students on this project yet"
          description="Choose solo or team and add the students. Then you can give a score."
          action={<Button onClick={onEditTeam}>Choose students</Button>}
        />
      )
    }
    // Remount after a save so the form starts from what the server stored.
    return <ScoreForm key={data.score?.publishedAt ?? 'draft'} data={data} onSaved={refetch} />
  }
  return <ScoreResult data={data} />
}

/* ---------- Supervisor: give scores ---------- */

const TEAM_KEY = 'team'
type Cell = { points: string; comment: string }
const cellKey = (studentId: string | null, part: string) => `${studentId ?? TEAM_KEY}:${part}`

function parsePoints(text: string): number | null {
  return text.trim() === '' ? null : Number(text)
}

function isInvalid(text: string, maxPoints: number): boolean {
  const n = parsePoints(text)
  return n !== null && (!Number.isFinite(n) || n < 0 || n > maxPoints)
}

function ScoreForm({ data, onSaved }: { data: ScoreResponse; onSaved: () => void }) {
  const { project, members, score } = data
  const isTeam = project.teamType === 'TEAM'
  const published = !!score?.publishedAt

  const [mode, setMode] = React.useState<ScoringMode>(() => effectiveMode(project.teamType, project.scoringMode))
  const [message, setMessage] = React.useState(score?.message ?? '')
  const [cells, setCells] = React.useState<Record<string, Cell>>(() => {
    const initial: Record<string, Cell> = {}
    for (const e of score?.entries ?? []) {
      initial[cellKey(e.studentId, e.part)] = { points: e.points === null ? '' : String(e.points), comment: e.comment ?? '' }
    }
    return initial
  })
  const [partDrafts, setPartDrafts] = React.useState<PartDraft[]>(() => toPartDrafts(data.parts))
  const [editingParts, setEditingParts] = React.useState(false)
  const [saving, setSaving] = React.useState<'draft' | 'publish' | null>(null)

  const columns: { id: string | null; name: string }[] = mode === 'SHARED' ? [{ id: null, name: 'Whole team' }] : members
  const parts = partDrafts.map((p) => ({ ...p, maxPoints: Number(p.maxPoints) || 0 }))
  const maxTotal = sumMax(parts)
  const cell = (id: string | null, part: string): Cell => cells[cellKey(id, part)] ?? { points: '', comment: '' }

  function setCell(id: string | null, part: string, patch: Partial<Cell>) {
    const key = cellKey(id, part)
    setCells((prev) => ({ ...prev, [key]: { ...(prev[key] ?? { points: '', comment: '' }), ...patch } }))
  }

  async function save(publish: boolean) {
    const checked = checkScoreParts(parts)
    if ('error' in checked) {
      toast.error(checked.error)
      setEditingParts(true)
      return
    }
    for (const c of columns) {
      for (const p of checked) {
        const { points } = cell(c.id, p.id)
        if (isInvalid(points, p.maxPoints)) {
          toast.error(`${p.label} for ${c.name} must be from 0 to ${p.maxPoints}`)
          return
        }
        if (publish && points.trim() === '') {
          toast.error(`Fill in ${p.label} for ${c.name} before publishing`)
          return
        }
      }
    }
    setSaving(publish ? 'publish' : 'draft')
    try {
      const res = await fetch(`/api/projects/${project.id}/score`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          message,
          publish,
          parts: checked,
          entries: columns.flatMap((c) =>
            checked.map((p) => {
              const { points, comment } = cell(c.id, p.id)
              return { studentId: c.id, part: p.id, points: parsePoints(points), comment }
            })
          ),
        }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || 'Request failed')
      toast.success(publish ? 'Score published' : 'Draft saved', {
        description: publish ? 'The students have been told.' : 'Students can’t see it yet.',
      })
      onSaved()
    } catch (err) {
      toast.error("Couldn't save the score", { description: err instanceof Error ? err.message : undefined })
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-6">
        {isTeam && (
          <Panel title="How do you want to score?">
            <ScoringModeFields value={mode} onChange={setMode} />
          </Panel>
        )}
        <Panel
          title="Scores"
          action={<Button variant="outline" size="sm" aria-expanded={editingParts} onClick={() => setEditingParts((v) => !v)}>{editingParts ? 'Done' : 'Change parts and points'}</Button>}
        >
          <p className="text-[17px]">
            {published
              ? `Published on ${format(new Date(score!.publishedAt!), 'd MMMM yyyy')}. Students see changes when you publish them.`
              : 'Students see nothing until you publish.'}
          </p>
          {editingParts && (
            <div className="flex flex-col gap-4 border-3 border-foreground p-4">
              <p className="text-[17px]">
                You decide what this project is scored on.
                {published && ' Students keep the score they have now until you publish your changes.'}
              </p>
              <ScorePartsEditor value={partDrafts} onChange={setPartDrafts} />
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full border-y-3 border-foreground text-[17px]">
              <thead>
                <tr className="border-b-3 border-foreground text-left text-[15px]">
                  <th scope="col" className="py-2 pr-4 font-bold">Part</th>
                  {columns.map((c) => <th scope="col" key={c.id ?? TEAM_KEY} className="min-w-44 py-2 pr-4 font-bold">{c.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {parts.map((p) => (
                  <tr key={p.id} className="border-b-3 border-foreground align-top">
                    <th scope="row" className="py-4 pr-4 text-left">
                      <span className="block font-bold">{p.label || 'New part'}</span>
                      <span className="block text-[15px] font-normal">out of {p.maxPoints}</span>
                    </th>
                    {columns.map((c) => {
                      const value = cell(c.id, p.id)
                      return (
                        <td key={c.id ?? TEAM_KEY} className="py-3 pr-4">
                          <div className="flex flex-col gap-2">
                            <Input
                              type="number" inputMode="decimal" min={0} max={p.maxPoints} step={0.5}
                              className="max-w-28 font-bold"
                              value={value.points}
                              onChange={(e) => setCell(c.id, p.id, { points: e.target.value })}
                              aria-label={`${p.label} for ${c.name}, out of ${p.maxPoints}`}
                              aria-invalid={isInvalid(value.points, p.maxPoints)}
                            />
                            <Input
                              value={value.comment}
                              onChange={(e) => setCell(c.id, p.id, { comment: e.target.value })}
                              placeholder="Note (optional)"
                              aria-label={`Note about ${p.label} for ${c.name}`}
                            />
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="py-4 pr-4 text-left font-bold">Total out of {maxTotal}</th>
                  {columns.map((c) => {
                    const total = sumPoints(parts.map((p) => ({ points: parsePoints(cell(c.id, p.id).points) })))
                    return <td key={c.id ?? TEAM_KEY} className="display-l py-3 pr-4">{Number.isFinite(total) ? total : '?'}</td>
                  })}
                </tr>
              </tbody>
            </table>
          </div>
          {mode === 'SHARED' && <p className="text-[17px]">{listNames(members)} get this score.</p>}
        </Panel>
      </div>

      <Panel title={isTeam ? 'Message to the team' : 'Message to the student'}>
        <Label htmlFor="score-message">{isTeam ? 'Every member reads this with their score.' : 'The student reads this with the score.'}</Label>
        <Textarea id="score-message" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => save(true)} disabled={saving !== null}>
            {saving === 'publish' ? 'Publishing…' : published ? 'Publish changes' : 'Publish scores'}
          </Button>
          {!published && (
            <Button variant="outline" onClick={() => save(false)} disabled={saving !== null}>
              {saving === 'draft' ? 'Saving…' : 'Save, do not publish'}
            </Button>
          )}
        </div>
        <p className="text-[15px]">Only you can give or change scores. The admin can see them after you publish.</p>
      </Panel>
    </div>
  )
}

function listNames(members: Member[]): string {
  return new Intl.ListFormat('en', { type: 'conjunction' }).format(members.map((m) => m.name))
}

/* ---------- Student and admin: read the score ---------- */

function ScoreResult({ data }: { data: ScoreResponse }) {
  const { project, members, score } = data
  if (!score?.publishedAt || score.entries.length === 0) {
    return (
      <Empty
        title="No score yet"
        description={`The score appears here when ${project.supervisorName} publishes it.`}
      />
    )
  }

  // One group per student, or a single group when the team shares the score.
  // A student only ever receives one group from the server.
  const groups = new Map<string | null, ScoreEntryData[]>()
  for (const e of score.entries) groups.set(e.studentId, [...(groups.get(e.studentId) ?? []), e])
  const nameOf = (id: string | null) => (id ? members.find((m) => m.id === id)?.name ?? 'Student' : 'Whole team')
  const isTeam = project.teamType === 'TEAM'

  return (
    <div className="flex flex-col gap-6">
      {[...groups].map(([studentId, entries]) => (
        <div key={studentId ?? TEAM_KEY} className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <section className="flex flex-col gap-2 border-6 border-foreground bg-accent p-6 text-accent-foreground">
            <h2 className="text-[17px] font-bold">{nameOf(studentId)}</h2>
            <p className="display text-[clamp(72px,10vw,120px)] leading-none">{sumPoints(entries)}</p>
            <p className="display-s">out of {sumMax(entries)}</p>
            <p className="mt-2 text-[15px]">
              Given by {score.scoredByName} on {format(new Date(score.publishedAt!), 'd MMMM yyyy')}.
              {isTeam && (studentId ? ' Each member of this team has their own score.' : ' Everybody on this team has the same score.')}
            </p>
          </section>
          <Panel title="How it was scored">
            <ul className="divide-y-3 divide-foreground border-y-3 border-foreground">
              {entries.map((e) => (
                <li key={e.part} className="grid items-center gap-x-5 gap-y-2 py-4 sm:grid-cols-[1fr_8rem_5rem] lg:grid-cols-[1fr_10rem_5rem]">
                  <div className="min-w-0">
                    <p className="text-[17px] font-bold">{e.label}</p>
                    {e.comment && <p className="text-[15px]">{e.comment}</p>}
                  </div>
                  <Progress value={((e.points ?? 0) / e.maxPoints) * 100} aria-label={`${e.label}: ${e.points} out of ${e.maxPoints}`} />
                  <p className="text-[17px] font-bold sm:text-right">{roundPoints(e.points ?? 0)} / {e.maxPoints}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      ))}
      {score.message && (
        <Panel title={`Message from ${score.scoredByName}`}>
          <p className="text-[17px] whitespace-pre-wrap">{score.message}</p>
        </Panel>
      )}
    </div>
  )
}
