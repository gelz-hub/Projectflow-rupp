'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { useMessagePerson } from '@/hooks/use-message-person'
import { BlockTabs, DateRow, Empty, Loading, PageBody, PageHeader, Panel, Person, Status, dateParts } from '@/components/blocks'
import { ProjectScore } from '@/components/project/project-score'
import { TeamDialog } from '@/components/project/team-dialog'
import { SendReportButton } from '@/components/send-report-button'
import { SmartImage, StatusPill } from '@/components/ui-shared'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ProjectFormDialog, type ProjectFormData } from '@/components/views/project-form-dialog'
import { SUBMISSION_TYPES, type Submission } from '@/components/views/review-queue'
import { dueLabel } from '@/lib/dates'
import type { Member, ScoringMode, TeamType } from '@/lib/scoring'
import { parseJson } from '@/lib/utils'

interface Project extends ProjectFormData {
  supervisorAvatar?: string | null
  teamMembers?: string | null
  teamType: TeamType
  scoringMode: ScoringMode
  archived?: boolean
}
interface ProjectData { item: Project; members: Member[] }

function teamLabel(project: Project, size: number) {
  return project.teamType === 'TEAM' ? `Team of ${size}` : 'Solo project'
}

/* ---------- Reports ---------- */

const REPORT_STATUS: Record<string, { label: string; tone: 'good' | 'waiting' | 'action' }> = {
  PENDING: { label: 'Waiting for an answer', tone: 'waiting' },
  APPROVED: { label: 'Approved', tone: 'good' },
  CHANGES_REQUESTED: { label: 'Needs changes', tone: 'action' },
}

/** Students get their own reports from the server, supervisors those sent to them. */
function Reports({ project, isMember, isSupervisor }: { project: Project; isMember: boolean; isSupervisor: boolean }) {
  const { navigate } = useAppStore()
  const { data, error, refetch } = useFetch<{ items: Submission[] }>('/api/submissions')
  if (error) return <Empty title="We could not load the reports" action={<Button onClick={refetch}>Try again</Button>} />
  if (!data) return <Loading />
  const items = data.items.filter((s) => s.projectId === project.id)

  return (
    <Panel
      title="Reports"
      action={
        isMember ? <SendReportButton project={project} onSent={refetch} /> : isSupervisor && <Button variant="outline" onClick={() => navigate('review-queue')}>Open review queue</Button>
      }
    >
      {items.length === 0 ? (
        <p className="text-[17px]">No reports sent yet.</p>
      ) : (
        <ul className="divide-y-3 divide-foreground border-y-3 border-foreground">
          {items.map((s) => {
            const status = REPORT_STATUS[s.status] ?? { label: s.status, tone: 'waiting' as const }
            const d = dateParts(s.submittedAt)
            return (
              <li key={s.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <p className="text-[17px] font-bold">{SUBMISSION_TYPES[s.type] ?? s.title}, {d.day} {d.monthLong} {d.year}</p>
                  <p className="text-[15px]">Sent by {s.studentName}</p>
                  {s.feedback && <p className="mt-1 text-[17px]">{s.feedback}</p>}
                </div>
                <Status tone={status.tone}>{status.label}</Status>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

/* ---------- Edit, archive, delete ---------- */

function ManagePanel({ project, canDelete, reload }: { project: Project; canDelete: boolean; reload: () => void }) {
  const { navigate } = useAppStore()
  const [editing, setEditing] = React.useState(false)
  const [busy, setBusy] = React.useState(false)

  async function run(init: RequestInit, done: string, after: () => void) {
    setBusy(true)
    try {
      const res = await fetch(`/api/projects/${project.id}`, init)
      if (!res.ok) throw new Error()
      toast.success(done)
      after()
    } catch {
      toast.error('That did not work. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  const archive = () =>
    run(
      { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ archived: !project.archived }) },
      project.archived ? 'The project is back in the list' : 'Project moved to the archive',
      () => (project.archived ? reload() : navigate('projects'))
    )

  return (
    <Panel title="Manage project">
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => setEditing(true)}>Edit project</Button>
        <Button variant="outline" disabled={busy} onClick={archive}>{project.archived ? 'Take out of archive' : 'Archive'}</Button>
        {canDelete && (
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="outline" disabled={busy}>Delete</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this project?</AlertDialogTitle>
                <AlertDialogDescription>“{project.title}” is deleted for good. You cannot undo it.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep it</AlertDialogCancel>
                <AlertDialogAction onClick={() => run({ method: 'DELETE' }, 'Project deleted', () => navigate('projects'))}>Delete project</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
      <ProjectFormDialog open={editing} onOpenChange={setEditing} mode="edit" project={project} onSaved={reload} />
    </Panel>
  )
}

/* ---------- Screen ---------- */

type Tab = 'overview' | 'reports' | 'score'

export function ProjectScreen({ id, initialTab }: { id: string; initialTab?: string }) {
  const { navigate, user } = useAppStore()
  const { messagePerson, opening } = useMessagePerson()
  const { data, loading, error, refetch } = useFetch<ProjectData>(`/api/projects/${id}`, [id])
  const [tab, setTab] = React.useState<Tab>(initialTab === 'score' || initialTab === 'reports' ? initialTab : 'overview')
  const [teamOpen, setTeamOpen] = React.useState(false)

  if (!data || data.item.id !== id) {
    return (
      <>
        <PageHeader title="Project" />
        <PageBody>
          {loading && !error ? <Loading rows={4} /> : <Empty title="We could not find this project" action={<Button onClick={() => navigate('projects')}>See all projects</Button>} />}
        </PageBody>
      </>
    )
  }

  const { item: project, members } = data
  // These mirror the server's checks, to hide what would otherwise be refused.
  const isAdmin = user?.role === 'ADMIN'
  const isSupervisor = user?.role === 'SUPERVISOR' && project.supervisorId === user.id
  const isMember = members.some((m) => m.id === user?.id)
  const inside = isAdmin || isSupervisor || isMember
  const shownTab = inside ? tab : 'overview'
  // Older projects only have the names of their students.
  const team: { id?: string; name: string; avatar: string | null }[] = members.length > 0 ? members : parseJson(project.teamMembers, [])
  const tags = parseJson<string[]>(project.tags, [])
  const supervisor = project.supervisorId ? { id: project.supervisorId, name: project.supervisorName, avatar: project.supervisorAvatar, role: 'SUPERVISOR' } : null

  return (
    <>
      <PageHeader
        title={project.title}
        subtitle={`${teamLabel(project, team.length)}, supervised by ${project.supervisorName}`}
        actions={
          <>
            <StatusPill status={project.status} />
            {supervisor && !isSupervisor && <Button variant="outline" disabled={opening} onClick={() => messagePerson(supervisor)}>Message supervisor</Button>}
            {isMember && <SendReportButton project={project} />}
          </>
        }
      />
      <PageBody>
        {inside && (
          <BlockTabs
            label="Project"
            value={shownTab}
            onChange={setTab}
            options={[
              { value: 'overview', label: 'Overview' },
              { value: 'reports', label: 'Reports' },
              { value: 'score', label: isSupervisor ? 'Give score' : 'Score' },
            ]}
          />
        )}
        {shownTab === 'reports' && <Reports project={project} isMember={isMember} isSupervisor={isSupervisor} />}
        {shownTab === 'score' && (
          <ProjectScore key={`${project.teamType}-${project.scoringMode}-${members.map((m) => m.id).join()}`} projectId={project.id} onEditTeam={() => setTeamOpen(true)} />
        )}
        {shownTab === 'overview' && (
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-6">
              <SmartImage src={project.coverImage} alt="" className="h-[220px] w-full border-6 border-foreground md:h-[340px]" />
              <Panel title="About"><p className="text-[17px] whitespace-pre-wrap">{project.description}</p></Panel>
              <Panel title="Progress">
                <DateRow date={project.deadline} title="Project deadline" detail={project.status === 'COMPLETED' ? 'Finished' : dueLabel(project.deadline)} />
                <div className="flex items-center gap-4">
                  <Progress value={project.progress} aria-label="Project progress" />
                  <span className="shrink-0 text-[17px] font-bold">{project.progress}% done</span>
                </div>
              </Panel>
            </div>
            <div className="flex min-w-0 flex-col gap-6">
              <Panel title={project.teamType === 'TEAM' ? 'Team' : 'Student'}>
                {team.length === 0 && <p className="text-[17px]">No students yet.</p>}
                {team.map((m, i) => <Person key={m.id ?? i} name={m.name} avatar={m.avatar} onClick={m.id ? () => navigate('student-profile', { id: m.id! }) : undefined} />)}
                {project.teamType === 'TEAM' && <p className="text-[15px]">{project.scoringMode === 'SHARED' ? 'One score for the team' : 'A score for each student'}</p>}
                {isSupervisor && <Button variant="outline" className="w-fit" onClick={() => setTeamOpen(true)}>Change team and scoring</Button>}
              </Panel>
              <Panel title="Supervisor">
                <Person name={project.supervisorName} avatar={project.supervisorAvatar} onClick={supervisor ? () => navigate('student-profile', { id: supervisor.id }) : undefined} />
                {isMember && <Button variant="outline" className="w-fit" onClick={() => navigate('meetings')}>See meetings</Button>}
              </Panel>
              {tags.length > 0 && (
                <Panel title="Built with">
                  <ul className="flex flex-wrap gap-2">
                    {tags.map((t) => <li key={t}><Status>{t}</Status></li>)}
                  </ul>
                </Panel>
              )}
              {project.departmentId && (
                <Panel title="Faculty">
                  <button className="link w-fit" onClick={() => navigate('department-detail', { id: project.departmentId! })}>See the faculty</button>
                </Panel>
              )}
              {(isAdmin || isSupervisor) && <ManagePanel project={project} canDelete={isAdmin} reload={refetch} />}
            </div>
          </div>
        )}
      </PageBody>
      {isSupervisor && teamOpen && (
        <TeamDialog
          projectId={project.id}
          initial={{ teamType: project.teamType, scoringMode: project.scoringMode, members }}
          open={teamOpen}
          onOpenChange={setTeamOpen}
          onSaved={refetch}
        />
      )}
    </>
  )
}

export function ProjectDetailView() {
  const { params } = useAppStore()
  const id = params.id ?? ''
  return <ProjectScreen key={`${id}-${params.tab ?? ''}`} id={id} initialTab={typeof params.tab === 'string' ? params.tab : undefined} />
}
