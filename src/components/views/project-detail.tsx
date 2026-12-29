'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { useMessagePerson } from '@/hooks/use-message-person'
import { BlockTabs, DateRow, Empty, Loading, PageBody, PageHeader, Panel, Person, Status } from '@/components/blocks'
import { ProjectDeadlines } from '@/components/project/deadlines'
import { ProjectFiles } from '@/components/project/files'
import { ProjectScore } from '@/components/project/project-score'
import { TeamDialog } from '@/components/project/team-dialog'
import { ReportList, scheduleLabel } from '@/components/reports/report-parts'
import { ScheduleDialog } from '@/components/reports/schedule-dialog'
import { SmartImage, StatusPill } from '@/components/ui-shared'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ProjectFormDialog, type ProjectFormData } from '@/components/views/project-form-dialog'
import { dueLabel } from '@/lib/dates'
import type { ProjectReports } from '@/lib/reports'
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

/** A student gets their own reports from the server, the supervisor and the admin everybody's. */
function Reports({ project, isMember, isSupervisor }: { project: Project; isMember: boolean; isSupervisor: boolean }) {
  const { navigate } = useAppStore()
  const { data, error, refetch } = useFetch<{ projects: ProjectReports[] }>(`/api/reports?projectId=${project.id}`)
  const [editing, setEditing] = React.useState(false)
  if (error) return <Empty title="We could not load the reports" action={<Button onClick={refetch}>Try again</Button>} />
  if (!data) return <Loading />
  const reports = data.projects[0]
  // An archived project has no open reports.
  if (!reports) return <Empty title="No reports to show" />

  return (
    <>
      <Panel
        title={reports.reportEvery ? scheduleLabel(reports.reportEvery, reports.dueAt) : 'No due date for reports'}
        action={
          !reports.finished && (isMember ? <Button onClick={() => navigate('reports', { project: project.id })}>Write report</Button>
            : isSupervisor && <Button variant={reports.reportEvery ? 'outline' : 'default'} onClick={() => setEditing(true)}>{reports.reportEvery ? 'Change' : 'Choose how often'}</Button>)
        }
      >
        {reports.dueAt && !reports.finished ? (
          <DateRow date={reports.dueAt} title="Progress report" detail={dueLabel(reports.dueAt)} />
        ) : (
          <p className="text-[17px]">{reports.finished ? 'This project is finished, so no more reports are due.' : isSupervisor ? 'Choose if students report every week, every month or once a semester.' : `${reports.supervisorName} has not chosen a date.${isMember ? ' You can still send a report.' : ''}`}</p>
        )}
      </Panel>
      {reports.students.map((s) => (
        <Panel
          key={s.student.id}
          title={isMember ? 'Your reports' : s.student.name}
          action={isSupervisor ? <button className="link min-h-11" onClick={() => navigate('reports', { project: project.id })}>Answer reports</button> : undefined}
        >
          <ReportList reports={s.reports} reading={isSupervisor} />
        </Panel>
      ))}
      {editing && <ScheduleDialog project={reports} onClose={() => setEditing(false)} onSaved={refetch} />}
    </>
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

const TABS = ['overview', 'deadlines', 'reports', 'files', 'score'] as const
type Tab = (typeof TABS)[number]

export function ProjectScreen({ id, initialTab }: { id: string; initialTab?: string }) {
  const { navigate, user } = useAppStore()
  const { messagePerson, opening } = useMessagePerson()
  const { data, loading, error, refetch } = useFetch<ProjectData>(`/api/projects/${id}`, [id])
  const [tab, setTab] = React.useState<Tab>(TABS.find((t) => t === initialTab) ?? 'overview')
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
            {isMember && project.status !== 'COMPLETED' && <Button onClick={() => navigate('reports', { project: project.id })}>Write report</Button>}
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
              { value: 'deadlines', label: 'Deadlines' },
              { value: 'reports', label: 'Reports' },
              { value: 'files', label: 'Files' },
              { value: 'score', label: isSupervisor ? 'Give score' : 'Score' },
            ]}
          />
        )}
        {shownTab === 'deadlines' && <ProjectDeadlines project={project} manage={isSupervisor} />}
        {shownTab === 'files' && <ProjectFiles projectId={project.id} />}
        {shownTab === 'reports' && <Reports project={project} isMember={isMember} isSupervisor={isSupervisor} />}
        {shownTab === 'score' && (
          <ProjectScore key={`${project.teamType}-${project.scoringMode}-${members.map((m) => m.id).join()}`} projectId={project.id} onEditTeam={() => setTeamOpen(true)} />
        )}
        {shownTab === 'overview' && (
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-6">
              <SmartImage src={project.coverImage} alt="" className="h-[220px] w-full border-6 border-foreground md:h-[340px]" />
              {inside && <ProjectDeadlines project={project} action={isSupervisor && <button className="link min-h-11" onClick={() => setTab('deadlines')}>Change deadlines</button>} />}
              <Panel title="About"><p className="text-[17px] whitespace-pre-wrap">{project.description}</p></Panel>
              <Panel title="Progress">
                {!inside && <DateRow date={project.deadline} title="Project deadline" detail={project.status === 'COMPLETED' ? 'Finished' : dueLabel(project.deadline)} />}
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
                  <button className="link min-h-11 w-fit" onClick={() => navigate('department-detail', { id: project.departmentId! })}>See the faculty</button>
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
