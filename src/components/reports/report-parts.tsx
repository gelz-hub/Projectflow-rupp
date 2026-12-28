'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { FileText } from 'lucide-react'
import { Status, type StatusTone } from '@/components/blocks'
import { daysUntil } from '@/lib/dates'
import type { ReportEvery, ReportItem } from '@/lib/reports'

/* Pieces of a progress report that students and supervisors both see. */

/** "Friday 8 January" */
export const longDay = (date: string) => format(new Date(date), 'EEEE d MMMM')

/** "today", "yesterday" or "on 5 March" */
export function sentWhen(date: string) {
  const days = -daysUntil(date)
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `on ${format(new Date(date), days > 300 ? 'd MMMM yyyy' : 'd MMMM')}`
}

export const daysLate = (due: string) => {
  const n = Math.max(1, -daysUntil(due))
  return `${n} ${n === 1 ? 'day' : 'days'} late`
}

/** "Every Friday", "Every month on the 15th" or "Once a semester" */
export function scheduleLabel(every: ReportEvery | null, dueAt: string | null) {
  if (!every || !dueAt) return 'Not chosen yet'
  const d = new Date(dueAt)
  return every === 'WEEKLY' ? `Every ${format(d, 'EEEE')}` : every === 'MONTHLY' ? `Every month, around the ${format(d, 'do')}` : 'Once a semester'
}

export function ReportStatus({ report, reading }: { report: ReportItem; reading?: boolean }) {
  const [label, tone]: [string, StatusTone] =
    report.status === 'PENDING' ? [reading ? 'To read' : report.late ? 'Sent late' : 'Not read yet', !reading && report.late ? 'action' : 'waiting']
      : report.status === 'CHANGES_REQUESTED' ? ['Needs changes', 'action']
        : report.late ? ['Sent late', 'action']
          : ['Reviewed', 'good']
  return <Status tone={tone}>{label}</Status>
}

export function FileRow({ url, name, onRemove }: { url: string; name: string | null; onRemove?: () => void }) {
  return (
    <div className="flex items-center gap-3 border-3 border-foreground p-4">
      <FileText aria-hidden className="size-6 shrink-0" />
      <span className="min-w-0 flex-1 text-[17px] font-bold break-words">{name || 'File'}</span>
      <a href={url} target="_blank" rel="noreferrer" className="link shrink-0">Open</a>
      {onRemove && <button type="button" className="link min-h-11 shrink-0" onClick={onRemove}>Remove</button>}
    </div>
  )
}

/** What the student wrote. */
export function ReportText({ report }: { report: ReportItem }) {
  const parts = [['Finished', report.finished], ['Next', report.next], ['Blocked by', report.blockers]].filter(([, text]) => text)
  return (
    <>
      {parts.length === 0 && <p className="text-[17px]">This report has no text.</p>}
      {parts.map(([title, text]) => (
        <div key={title} className="flex flex-col gap-1">
          <h3 className="display-xs">{title}</h3>
          <p className="text-[17px] break-words whitespace-pre-wrap">{text}</p>
        </div>
      ))}
      {report.fileUrl && <FileRow url={report.fileUrl} name={report.fileName} />}
    </>
  )
}

/** Sent reports, newest first, with the supervisor's feedback. Each one opens to show its text. */
export function ReportList({ reports, reading, children }: { reports: ReportItem[]; reading?: boolean; children?: (report: ReportItem) => React.ReactNode }) {
  const [all, setAll] = React.useState(false)
  const [open, setOpen] = React.useState<string | null>(null)
  if (reports.length === 0) return <p className="text-[17px]">No reports sent yet.</p>
  return (
    <>
      <ul className="divide-y-3 divide-foreground border-y-3 border-foreground">
        {(all ? reports : reports.slice(0, 3)).map((r) => (
          <li key={r.id} className="flex flex-col gap-3 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[17px] font-bold">Report {r.number}</p>
                <p className="text-[15px]">Sent {sentWhen(r.submittedAt)}</p>
              </div>
              <ReportStatus report={r} reading={reading} />
            </div>
            {r.feedback && <p className="text-[17px] break-words whitespace-pre-wrap"><span className="sr-only">Feedback: </span>{r.feedback}</p>}
            {children ? children(r) : (
              <button type="button" aria-expanded={open === r.id} className="link min-h-11 w-fit" onClick={() => setOpen(open === r.id ? null : r.id)}>
                {open === r.id ? 'Close' : 'Read'}<span className="sr-only"> report {r.number}</span>
              </button>
            )}
            {!children && open === r.id && <ReportText report={r} />}
          </li>
        ))}
      </ul>
      {!all && reports.length > 3 && <button type="button" className="link min-h-11 w-fit" onClick={() => setAll(true)}>See all {reports.length} reports</button>}
    </>
  )
}
