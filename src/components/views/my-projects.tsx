'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { useFetch } from '@/hooks/use-fetch'
import { DateRow, Empty, Loading, PageBody, PageHeader, Panel } from '@/components/blocks'
import { StatusPill } from '@/components/ui-shared'
import { Button } from '@/components/ui/button'
import { ProjectScreen } from '@/components/views/project-detail'
import { dueLabel } from '@/lib/dates'

interface ProjectItem { id: string; title: string; description: string; status: string; deadline: string; supervisorName: string; teamType: string }

/** One project opens at once. With more, the student picks from a list. */
export function MyProjectsView() {
  const { navigate } = useAppStore()
  const { data, error, refetch } = useFetch<{ items: ProjectItem[] }>('/api/projects?mine=true&limit=50')
  const items = data?.items ?? []

  if (items.length === 1) return <ProjectScreen id={items[0].id} />

  return (
    <>
      <PageHeader title={items.length > 1 ? 'My Projects' : 'My Project'} subtitle={items.length > 1 ? `You work on ${items.length} projects` : undefined} />
      <PageBody>
        {error ? (
          <Empty title="We could not load your project" action={<Button onClick={refetch}>Try again</Button>} />
        ) : !data ? (
          <Loading rows={4} />
        ) : items.length === 0 ? (
          <Empty title="No project yet" description="Your project starts when your supervisor approves your proposal." action={<Button onClick={() => navigate('proposals')}>Go to proposal</Button>} />
        ) : (
          items.map((p) => (
            <Panel key={p.id} title={p.title} action={<StatusPill status={p.status} />}>
              <p className="line-clamp-2 max-w-[900px] text-[17px]">{p.description}</p>
              <DateRow
                date={p.deadline}
                title={p.status === 'COMPLETED' ? 'Finished' : dueLabel(p.deadline)}
                detail={`${p.teamType === 'TEAM' ? 'Team' : 'Solo'} project, supervised by ${p.supervisorName}`}
              />
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => navigate('project-detail', { id: p.id })}>Open project</Button>
                {p.status !== 'COMPLETED' && <Button variant="outline" onClick={() => navigate('reports', { project: p.id })}>Write report</Button>}
                <Button variant="outline" onClick={() => navigate('project-detail', { id: p.id, tab: 'score' })}>See score</Button>
              </div>
            </Panel>
          ))
        )}
      </PageBody>
    </>
  )
}
