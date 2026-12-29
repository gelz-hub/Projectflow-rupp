'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** The set of "pages" the SPA can render. Driven by client-side state. */
export type ViewId =
  | 'landing'
  | 'features'
  | 'events'
  | 'faq'
  | 'login'
  | 'dashboard'
  | 'news'
  | 'news-detail'
  | 'gallery'
  | 'departments'
  | 'department-detail'
  | 'students'
  | 'student-profile'
  | 'projects'
  | 'project-detail'
  | 'analytics'
  | 'calendar'
  | 'meetings'
  | 'meeting-detail'
  | 'notifications'
  | 'my-projects'
  | 'review-queue'
  | 'reports'
  | 'my-students'
  | 'messages'
  | 'admin'
  | 'settings'
  | 'proposals'
  | 'proposal-detail'
  | 'audit-logs'

export type Role = 'STUDENT' | 'SUPERVISOR' | 'ADMIN'

/**
 * The single "home" view for a role — where login lands, where the account
 * menu's "Dashboard" action goes, and where the app falls back to when
 * history is exhausted or an inaccessible view is hit. Admin's home is the
 * Admin Panel (`'admin'`) since that's the only dashboard-shaped page
 * represented in the Admin Portal's own navigation; Student/Supervisor keep
 * the existing personal `'dashboard'` view, unchanged. Kept as a single
 * function so every call site (login, back(), the permission-redirect
 * effect in page.tsx) stays in sync rather than each hardcoding its own copy.
 */
export function homeViewForRole(role: Role | null | undefined): ViewId {
  return role === 'ADMIN' ? 'admin' : 'dashboard'
}

export interface AuthUser {
  id: string
  name: string
  email: string
  avatar: string
  role: Role
  title: string
  departmentId: string
}

export interface NavParams {
  id?: string
  slug?: string
  category?: string
  [k: string]: unknown
}

/** What each step in the browser history remembers. `depth` 0 is the first page. */
export interface HistoryEntry { view: ViewId; params: NavParams; depth: number }

export function historyEntry(state: unknown): HistoryEntry | null {
  return (state as { page?: HistoryEntry } | null)?.page ?? null
}

function writeHistory(view: ViewId, params: NavParams, mode: 'push' | 'replace' | 'first') {
  if (typeof window === 'undefined') return
  const depth = historyEntry(window.history.state)?.depth ?? 0
  const page: HistoryEntry = { view, params, depth: mode === 'push' ? depth + 1 : mode === 'first' ? 0 : depth }
  // Next.js keeps its own values in the same state, so add to them.
  const state = { ...window.history.state, page }
  if (mode === 'push') window.history.pushState(state, '')
  else window.history.replaceState(state, '')
  useAppStore.setState({ canGoBack: page.depth > 0 })
  window.scrollTo({ top: 0, behavior: 'instant' })
}

interface AppState {
  view: ViewId
  params: NavParams
  /** `replace` swaps the current page instead of adding a step to go back to. */
  navigate: (view: ViewId, params?: NavParams, options?: { replace?: boolean }) => void
  back: () => void
  /** Shows the page the browser went to with its Back or Forward button. */
  restore: (entry: HistoryEntry) => void
  canGoBack: boolean
  activeConversationId: string | null
  openConversation: (conversationId: string) => void
  // auth
  user: AuthUser | null
  login: (user: AuthUser) => void
  logout: () => void
  /** Sets the user without navigating — used to reconcile session state on load. */
  setUser: (user: AuthUser | null) => void
  // command palette
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
  // notification panel
  notifPanelOpen: boolean
  setNotifPanelOpen: (open: boolean) => void
  // mobile sidebar
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  // favourites bar
  favourites: string[]
  toggleFavourite: (id: string) => void
}


export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      view: 'landing',
      params: {},
      canGoBack: false,
      navigate: (view, params = {}, options) => {
        const { view: curView, params: curParams } = get()
        const same = curView === view && JSON.stringify(curParams) === JSON.stringify(params)
        set(curView === view ? { view, params } : { view, params, activeConversationId: null })
        writeHistory(view, params, same || options?.replace ? 'replace' : 'push')
      },
      back: () => {
        if (get().canGoBack) window.history.back()
        else get().navigate(homeViewForRole(get().user?.role), {}, { replace: true })
      },
      restore: ({ view, params, depth }) => {
        set({ view, params, canGoBack: depth > 0, activeConversationId: null, sidebarOpen: false, commandOpen: false, notifPanelOpen: false })
        window.scrollTo({ top: 0, behavior: 'instant' })
      },
      activeConversationId: null,
      openConversation: (conversationId: string) => {
        get().navigate('messages')
        set({ activeConversationId: conversationId })
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'instant' })
        }
      },
      user: null,
      login: (user) => {
        set({ user, view: homeViewForRole(user.role), params: {} })
        writeHistory(homeViewForRole(user.role), {}, 'first')
      },
      logout: () => {
        set({ user: null, view: 'landing', params: {} })
        writeHistory('landing', {}, 'first')
      },
      setUser: (user) => set({ user }),
      commandOpen: false,
      setCommandOpen: (open) => set({ commandOpen: open }),
      notifPanelOpen: false,
      setNotifPanelOpen: (open) => set({ notifPanelOpen: open }),
      sidebarOpen: false,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      favourites: [],
      toggleFavourite: (id) => {
        const favs = get().favourites
        set({
          favourites: favs.includes(id)
            ? favs.filter((x) => x !== id)
            : [...favs, id],
        })
      },
    }),
    {
      name: 'rupp-projectflow-store',
      version: 1,
      // Favourites used to start with four menu items nobody had picked. Clear
      // that untouched default and keep any list the person changed.
      migrate: (saved) => {
        const state = saved as Partial<AppState>
        if (state.favourites?.join() === 'dashboard,projects,news,analytics') state.favourites = []
        return state as AppState
      },
      partialize: (s) => ({
        favourites: s.favourites,
        user: s.user,
      }),
    }
  )
)

/** Role-based access control — which views each role can access */
export const ROLE_VIEWS: Record<Role, ViewId[]> = {
  STUDENT: [
    'dashboard', 'news', 'news-detail', 'gallery', 'departments',
    'department-detail', 'students', 'student-profile', 'projects',
    'project-detail', 'analytics', 'calendar', 'meetings',
    'meeting-detail', 'notifications', 'my-projects', 'reports', 'messages', 'settings',
    'proposals', 'proposal-detail',
  ],
  SUPERVISOR: [
    'dashboard', 'news', 'news-detail', 'gallery', 'departments',
    'department-detail', 'students', 'student-profile', 'projects',
    'project-detail', 'analytics', 'calendar', 'meetings',
    'meeting-detail', 'notifications', 'review-queue', 'reports', 'my-students', 'messages', 'settings',
    'proposals', 'proposal-detail',
  ],
  ADMIN: [
    'dashboard', 'news', 'news-detail', 'gallery', 'departments',
    'department-detail', 'students', 'student-profile', 'projects',
    'project-detail', 'analytics', 'calendar', 'meetings',
    'meeting-detail', 'notifications', 'messages', 'admin', 'settings',
    'proposals', 'proposal-detail', 'audit-logs',
  ],
}

export const ROLE_LABELS: Record<Role, string> = {
  STUDENT: 'Student',
  SUPERVISOR: 'Supervisor',
  ADMIN: 'Administrator',
}

export const ROLE_COLORS: Record<Role, string> = {
  STUDENT: 'bg-info/15 text-info',
  SUPERVISOR: 'bg-accent/15 text-accent-foreground',
  ADMIN: 'bg-destructive/15 text-destructive',
}

export function canAccess(role: Role | null, view: ViewId): boolean {
  if (!role) return false
  if (view === 'landing' || view === 'features' || view === 'events' || view === 'faq' || view === 'login') return true
  return ROLE_VIEWS[role].includes(view)
}
