'use client'

import * as React from 'react'
import { addMonths, format, nextFriday } from 'date-fns'
import { toast } from 'sonner'
import { Field } from '@/components/blocks'
import { ChoiceCard } from '@/components/project/team-setup-fields'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { dayFromNow } from '@/lib/dates'
import { REPORT_EVERY, type ReportEvery } from '@/lib/reports'

const DETAIL: Record<ReportEvery, string> = {
  WEEKLY: 'On the same weekday',
  MONTHLY: 'On the same day of the month',
  SEMESTER: 'You choose the date for each semester',
}

/** A date to start from. Nobody told us when a semester ends, so that one stays empty. */
const firstDue = (every: ReportEvery) =>
  every === 'WEEKLY' ? format(nextFriday(new Date()), 'yyyy-MM-dd') : every === 'MONTHLY' ? format(addMonths(new Date(), 1), 'yyyy-MM-dd') : ''

/** The supervisor chooses how often the students of one project report. */
export function ScheduleDialog({
  project, onClose, onSaved,
}: {
  project: { id: string; title: string; reportEvery: ReportEvery | null; dueAt: string | null }
  onClose: () => void
  onSaved: () => void
}) {
  const today = dayFromNow(0)
  // Due dates are midnight UTC of their day, so the first ten letters are the day.
  const current = project.dueAt && project.dueAt.slice(0, 10) >= today ? project.dueAt.slice(0, 10) : ''
  const [every, setEvery] = React.useState<ReportEvery | null>(project.reportEvery)
  const [due, setDue] = React.useState(current)
  const [saving, setSaving] = React.useState(false)
  const name = React.useId()

  function choose(next: ReportEvery) {
    setEvery(next)
    setDue(next === project.reportEvery ? current : firstDue(next))
  }

  async function save(body: { every: ReportEvery | null; due?: string }) {
    setSaving(true)
    try {
      const res = await fetch(`/api/projects/${project.id}/reports`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error)
      toast.success(body.every ? 'Saved' : 'Reports have no due date now')
      onClose()
      onSaved()
    } catch (err) {
      toast.error('Could not save it', { description: err instanceof Error ? err.message : undefined })
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && !saving && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>How often should they report?</DialogTitle>
          <DialogDescription>{project.title}. Every student on the project sends their own report.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-3">
          {(Object.keys(REPORT_EVERY) as ReportEvery[]).map((e) => (
            <ChoiceCard key={e} name={name} checked={every === e} onSelect={() => choose(e)} title={REPORT_EVERY[e]} description={DETAIL[e]} />
          ))}
        </div>
        {every && (
          <Field id="report-due" label={every === 'SEMESTER' ? 'The report is due on' : 'The next report is due on'} hint="Students get a reminder before this day.">
            <Input id="report-due" type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} />
          </Field>
        )}
        <DialogFooter>
          {project.reportEvery && <Button variant="outline" disabled={saving} onClick={() => save({ every: null })}>Remove due dates</Button>}
          <Button disabled={saving || !every || !due} onClick={() => save({ every, due })}>{saving ? 'Saving…' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
