'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Award, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { EmptyState } from '@/components/ui-shared'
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
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-6 text-sm">
          <span>Couldn&apos;t load the score.</span>
          <Button size="sm" variant="outline" onClick={refetch}>Try again</Button>
        </CardContent>
      </Card>
    )
  }
  if (!data) return <div className="h-48 animate-shimmer rounded-xl" />

  if (data.canScore) {
    if (data.members.length === 0) {
      return (
        <EmptyState
          icon={<Award className="size-12" />}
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
    <div className="space-y-6">
      {isTeam && (
        <Card>
          <CardHeader><CardTitle className="text-base">How do you want to score?</CardTitle></CardHeader>
          <CardContent><ScoringModeFields value={mode} onChange={setMode} /></CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Scores</CardTitle>
          <CardDescription>
            {published
              ? `Published on ${format(new Date(score!.publishedAt!), 'd MMMM yyyy')}. Changes reach the students when you publish them.`
              : 'Students see nothing until you publish.'}
          </CardDescription>
          <Button variant="outline" size="sm" className="mt-2 w-fit" aria-expanded={editingParts} onClick={() => setEditingParts((v) => !v)}>
            {editingParts ? 'Done' : 'Change parts and points'}
          </Button>
        </CardHeader>
        {editingParts && (
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              You decide what this project is scored on.
              {published && ' Students keep the score they have now until you publish your changes.'}
            </p>
            <ScorePartsEditor value={partDrafts} onChange={setPartDrafts} />
          </CardContent>
        )}
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th scope="col" className="py-2 pr-4 font-medium">Part</th>
                {columns.map((c) => <th scope="col" key={c.id ?? TEAM_KEY} className="min-w-40 py-2 pr-3 font-medium">{c.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {parts.map((p) => (
                <tr key={p.id} className="border-b align-top">
                  <th scope="row" className="py-3 pr-4 text-left font-medium">
                    {p.label || 'New part'}, out of {p.maxPoints}
                  </th>
                  {columns.map((c) => {
                    const value = cell(c.id, p.id)
                    return (
                      <td key={c.id ?? TEAM_KEY} className="space-y-1.5 py-3 pr-3">
                        <Input
                          type="number" inputMode="decimal" min={0} max={p.maxPoints} step={0.5}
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
                          className="h-8 text-xs md:text-xs"
                        />
                      </td>
                    )
                  })}
                </tr>
              ))}
              <tr>
                <th scope="row" className="py-4 pr-4 text-left text-base font-semibold">Total out of {maxTotal}</th>
                {columns.map((c) => {
                  const points = parts.map((p) => ({ points: parsePoints(cell(c.id, p.id).points) }))
                  const total = sumPoints(points)
                  return (
                    <td key={c.id ?? TEAM_KEY} className="py-4 pr-3 text-2xl font-bold tabular-nums">
                      {Number.isFinite(total) ? total : '–'}
                    </td>
                  )
                })}
              </tr>
            </tbody>
          </table>
          {mode === 'SHARED' && (
            <p className="text-xs text-muted-foreground">{listNames(members)} get this score.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{isTeam ? 'Message to the team' : 'Message to the student'}</CardTitle>
          <CardDescription>{isTeam ? 'Every member reads this with their score.' : 'The student reads this with the score.'}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Label htmlFor="score-message" className="sr-only">Message</Label>
          <Textarea id="score-message" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => save(true)} disabled={saving !== null}>
              {saving === 'publish' && <Loader2 className="size-4 animate-spin" />}
              {published ? 'Publish changes' : 'Publish score'}
            </Button>
            {!published && (
              <Button variant="outline" onClick={() => save(false)} disabled={saving !== null}>
                {saving === 'draft' && <Loader2 className="size-4 animate-spin" />}
                Save, do not publish
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">Only you can give or change scores. The admin can see them after you publish.</p>
        </CardContent>
      </Card>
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
      <EmptyState
        icon={<Award className="size-12" />}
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
    <div className="space-y-6">
      {[...groups].map(([studentId, entries]) => (
        <div key={studentId ?? TEAM_KEY} className="grid gap-6 lg:grid-cols-3">
          <Card className="self-start border-primary/40 bg-primary/10">
            <CardContent className="space-y-1 p-6">
              <div className="text-sm font-medium">{nameOf(studentId)}</div>
              <div className="text-6xl font-bold tabular-nums">{sumPoints(entries)}</div>
              <div className="text-sm font-medium">out of {sumMax(entries)}</div>
              <p className="pt-2 text-xs text-muted-foreground">
                Given by {score.scoredByName} on {format(new Date(score.publishedAt!), 'd MMMM yyyy')}.
                {isTeam && (studentId ? ' Each member of this team has their own score.' : ' Everybody on this team has the same score.')}
              </p>
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="text-base">How it was scored</CardTitle></CardHeader>
            <CardContent className="divide-y">
              {entries.map((e) => (
                <div key={e.part} className="grid items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[1fr_10rem_5rem]">
                  <div>
                    <div className="text-sm font-medium">{e.label}</div>
                    {e.comment && <p className="text-xs text-muted-foreground">{e.comment}</p>}
                  </div>
                  <Progress value={((e.points ?? 0) / e.maxPoints) * 100} aria-label={`${e.label}: ${e.points} out of ${e.maxPoints}`} />
                  <div className="text-sm font-semibold tabular-nums sm:text-right">{roundPoints(e.points ?? 0)} / {e.maxPoints}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ))}
      {score.message && (
        <Card>
          <CardHeader><CardTitle className="text-base">Message from {score.scoredByName}</CardTitle></CardHeader>
          <CardContent className="whitespace-pre-wrap text-sm">{score.message}</CardContent>
        </Card>
      )}
    </div>
  )
}
