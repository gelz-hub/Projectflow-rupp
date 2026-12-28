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

interface AppState {
  view: ViewId
  params: NavParams
  _history: { view: ViewId; params: NavParams }[]
  navigate: (view: ViewId, params?: NavParams) => void
  back: () => void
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
      _history: [] as { view: ViewId; params: NavParams }[],
      canGoBack: false,
      navigate: (view, params = {}) => {
        const { view: curView, params: curParams, _history } = get()
        // Don't push duplicate consecutive views
        if (curView !== view) {
          set({
            view,
            params,
            _history: [..._history, { view: curView, params: curParams }].slice(-20),
            canGoBack: true,
            activeConversationId: null,
          })
        } else {
          set({ view, params })
        }
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'instant' })
        }
      },
      back: () => {
        const { _history, user } = get()
        if (_history.length === 0) {
          set({ view: homeViewForRole(user?.role), params: {}, canGoBack: false })
          return
        }
        const prev = _history[_history.length - 1]
        set({
          view: prev.view,
          params: prev.params,
          _history: _history.slice(0, -1),
          canGoBack: _history.length > 1,
        })
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'instant' })
        }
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
      login: (user) => set({ user, view: homeViewForRole(user.role), _history: [], canGoBack: false }),
      logout: () => set({ user: null, view: 'landing', _history: [], canGoBack: false }),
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
