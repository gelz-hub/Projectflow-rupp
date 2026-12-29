'use client'

import * as React from 'react'
import { useAppStore, canAccess, historyEntry, homeViewForRole } from '@/lib/store'
import { UserPortalShell } from '@/components/portals/user-portal/shell'
import { AdminPortalShell } from '@/components/portals/admin-portal/shell'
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
import { ReportsView } from '@/components/views/reports'
import { MyStudentsView } from '@/components/views/my-students'
import { MessagesView } from '@/components/views/messages'
import { AdminView } from '@/components/views/admin'
import { SettingsView } from '@/components/views/settings'
import { ProposalsView } from '@/components/views/proposals'
import { ProposalDetailView } from '@/components/views/proposal-detail'
import { AuditLogsView } from '@/components/views/audit-logs'
import { MarketingShell } from '@/components/app/marketing-shell'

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
  reports: ReportsView,
  'my-students': MyStudentsView,
  messages: MessagesView,
  admin: AdminView,
  settings: SettingsView,
  proposals: ProposalsView,
  'proposal-detail': ProposalDetailView,
  'audit-logs': AuditLogsView,
}

/** Screens a visitor can read without signing in. They sit in the public frame. */
const VISITOR_VIEWS = new Set<string>(['news', 'news-detail', 'departments', 'department-detail'])

/** Admin uses the management-console shell; everyone else uses the standard portal. */
function isAdminPortalRole(role: string | undefined) {
  return role === 'ADMIN'
}

export default function Page() {
  const { view, user, navigate, restore, setUser } = useAppStore()
  const [sessionChecked, setSessionChecked] = React.useState(false)

  // The browser's Back and Forward buttons move between the pages of the app.
  React.useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const entry = historyEntry(e.state)
      if (entry) restore(entry)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [restore])

  // A copied news link opens its story. Any other address starts at the front page.
  React.useEffect(() => {
    const query = new URLSearchParams(window.location.search)
    const story = query.get('view') === 'news-detail' ? query.get('id') : null
    if (window.location.search) window.history.replaceState(window.history.state, '', window.location.pathname)
    if (story) navigate('news-detail', { id: story }, { replace: true })
    else navigate(useAppStore.getState().view, useAppStore.getState().params, { replace: true })
  }, [navigate])

  // Reconcile the persisted (localStorage) user against the real, server-verified
  // session cookie on load — a stale/tampered client user object is corrected
  // (or cleared) rather than trusted blindly, since it's the only real
  // enforcement point available in a single-route client-rendered SPA.
  React.useEffect(() => {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 8000)
    fetch('/api/auth/me', { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((data) => {
        if (data.user) {
          if (!user || user.id !== data.user.id) setUser(data.user)
        } else {
          // A failed / empty session check means "not logged in" — never keep
          // a stale persisted user around, or the app renders as logged-in and
          // then every API call 401s.
          setUser(null)
        }
      })
      .catch(() => setUser(null))
      .finally(() => {
        clearTimeout(timer)
        setSessionChecked(true)
      })
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
    // Only run once on mount — setUser intentionally excluded from deps so
    // this doesn't re-fire in response to its own state updates.
  }, [])

  // Redirect to login if trying to access an app view without auth (after render).
  // Waits for the session check above so a hard refresh doesn't flash to the
  // login screen while /api/auth/me is still confirming a valid cookie.
  React.useEffect(() => {
    if (sessionChecked && !user && !PUBLIC_VIEWS[view] && !VISITOR_VIEWS.has(view)) {
      navigate('login', {}, { replace: true })
    }
  }, [sessionChecked, user, view, navigate])

  // Redirect to the role's home dashboard if authenticated but lacks permission for
  // the current view — Admin's home is the Admin Panel, matching its own sidebar's
  // "Dashboard" item, not the generic personal dashboard (see homeViewForRole).
  React.useEffect(() => {
    if (user && !PUBLIC_VIEWS[view] && view !== 'login' && !canAccess(user.role, view)) {
      navigate(homeViewForRole(user.role), {}, { replace: true })
    }
  }, [user, view, navigate])

  // `view` is intentionally not persisted (see useAppStore's partialize) — only
  // `user` survives a reload. Without this, a hard refresh always restarts at
  // the default `view: 'landing'`, so an already-authenticated user gets bounced
  // to the marketing page instead of staying in the app. Once the session check
  // confirms they're really logged in, send them to their role's home view.
  React.useEffect(() => {
    if (sessionChecked && user && (view === 'landing' || view === 'login')) {
      navigate(homeViewForRole(user.role), {}, { replace: true })
    }
  }, [sessionChecked, user, view, navigate])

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

  // Still confirming the session cookie — avoid flashing stale persisted state
  if (!sessionChecked) {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <div className="size-10 border-6 border-primary border-t-accent animate-spin" />
      </div>
    )
  }

  // A visitor on a news or faculty page: same screen, public header and footer
  if (!user && VISITOR_VIEWS.has(view)) {
    const VisitorView = APP_VIEWS[view]
    return (
      <MarketingShell>
        <VisitorView />
      </MarketingShell>
    )
  }

  // Not authenticated and trying to access app view — render nothing (redirect effect will fire)
  if (!user) return null

  // Authenticated but lacks permission — render nothing (redirect effect will fire)
  if (!canAccess(user.role, view)) return null

  const ViewComponent = APP_VIEWS[view] ?? DashboardView
  const Shell = isAdminPortalRole(user.role) ? AdminPortalShell : UserPortalShell
  return (
    <>
      <Shell>
        <ViewComponent />
      </Shell>
      <NotificationPanel />
      <CommandPalette />
    </>
  )
}
