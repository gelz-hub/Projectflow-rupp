'use client'

import * as React from 'react'
import { useAppStore, canAccess } from '@/lib/store'
import { Sidebar, Topbar } from '@/components/app/sidebar'
import { Footer } from '@/components/app/footer'
import { NotificationPanel } from '@/components/app/notification-panel'
import { CommandPalette } from '@/components/app/command-palette'

// Marketing views (public — no auth required)
import { LandingView } from '@/components/views/landing'
import { FeaturesView } from '@/components/views/features'
import { EventsView } from '@/components/views/events'
import { FaqView } from '@/components/views/faq'
import { LoginView } from '@/components/views/login'

// App views (auth required — rendered inside the app shell)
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
import { MyProjectsView } from '@/components/views/my-projects'
import { ReviewQueueView } from '@/components/views/review-queue'
import { MyStudentsView } from '@/components/views/my-students'
import { MessagesView } from '@/components/views/messages'
import { AdminView } from '@/components/views/admin'

const PUBLIC_VIEWS: Record<string, React.ComponentType> = {
  landing: LandingView,
  features: FeaturesView,
  events: EventsView,
  faq: FaqView,
  login: LoginView,
}

const APP_VIEWS: Record<string, React.ComponentType> = {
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
  'my-projects': MyProjectsView,
  'review-queue': ReviewQueueView,
  'my-students': MyStudentsView,
  messages: MessagesView,
  admin: AdminView,
}

export default function Page() {
  const { view, user, navigate, back, canGoBack } = useAppStore()

  // Wire up browser back button to our in-app navigation history
  React.useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      if (canGoBack) {
        back()
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [canGoBack, back])

  // Redirect to login if trying to access an app view without auth (after render)
  React.useEffect(() => {
    if (!user && !PUBLIC_VIEWS[view] && view !== 'login') {
      navigate('login')
    }
  }, [user, view, navigate])

  // Redirect to dashboard if authenticated but lacks permission for current view
  React.useEffect(() => {
    if (user && !PUBLIC_VIEWS[view] && view !== 'login' && !canAccess(user.role, view)) {
      navigate('dashboard')
    }
  }, [user, view, navigate])

  // Public views (landing, features, events, faq, login) — no auth required
  if (PUBLIC_VIEWS[view]) {
    const PublicView = PUBLIC_VIEWS[view]
    return (
      <>
        <PublicView />
        <NotificationPanel />
        <CommandPalette />
      </>
    )
  }

  // Not authenticated and trying to access app view — render nothing (redirect effect will fire)
  if (!user) return null

  // Authenticated but lacks permission — render nothing (redirect effect will fire)
  if (!canAccess(user.role, view)) return null

  const ViewComponent = APP_VIEWS[view] ?? DashboardView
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
