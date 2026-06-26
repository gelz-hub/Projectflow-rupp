'use client'

import * as React from 'react'
import { useAppStore } from '@/lib/store'
import { Sidebar, Topbar } from '@/components/app/sidebar'
import { Footer } from '@/components/app/footer'
import { NotificationPanel } from '@/components/app/notification-panel'
import { CommandPalette } from '@/components/app/command-palette'
import { cn } from '@/lib/utils'

// View components — lazy-loaded for code-splitting
import { LandingView } from '@/components/views/landing'
import { DashboardView } from '@/components/views/dashboard'
import { NewsView } from '@/components/views/news'
import { NewsDetailView } from '@/components/views/news-detail'
import { GalleryView } from '@/components/views/gallery'
import { DepartmentsView } from '@/components/views/departments'
import { DepartmentDetailView } from '@/components/views/department-detail'
import { StudentsView } from '@/components/views/students'
import { StudentProfileView } from '@/components/views/student-profile'
import { ProjectsView } from '@/components/views/projects'
import { ProjectDetailView } from '@/components/views/project-detail'
import { AnalyticsView } from '@/components/views/analytics'
import { CalendarView } from '@/components/views/calendar'
import { MeetingsView } from '@/components/views/meetings'
import { MeetingDetailView } from '@/components/views/meeting-detail'
import { NotificationsView } from '@/components/views/notifications'

const VIEW_COMPONENTS: Record<string, React.ComponentType> = {
  landing: LandingView,
  dashboard: DashboardView,
  news: NewsView,
  'news-detail': NewsDetailView,
  gallery: GalleryView,
  departments: DepartmentsView,
  'department-detail': DepartmentDetailView,
  students: StudentsView,
  'student-profile': StudentProfileView,
  projects: ProjectsView,
  'project-detail': ProjectDetailView,
  analytics: AnalyticsView,
  calendar: CalendarView,
  meetings: MeetingsView,
  'meeting-detail': MeetingDetailView,
  notifications: NotificationsView,
}

export default function Page() {
  const { view } = useAppStore()
  const isLanding = view === 'landing'
  const ViewComponent = VIEW_COMPONENTS[view] ?? LandingView

  if (isLanding) {
    return (
      <>
        <LandingView />
        <NotificationPanel />
        <CommandPalette />
      </>
    )
  }

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main className="flex-1 min-w-0">
          <ViewComponent />
        </main>
        <Footer />
      </div>
      <NotificationPanel />
      <CommandPalette />
    </div>
  )
}
