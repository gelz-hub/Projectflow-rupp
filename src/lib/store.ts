'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** The set of "pages" the SPA can render. Driven by client-side state. */
export type ViewId =
  | 'landing'
  | 'features'
  | 'events'
  | 'faq'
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
  | 'admin'

export interface NavParams {
  id?: string
  slug?: string
  category?: string
  [k: string]: unknown
}

interface AppState {
  view: ViewId
  params: NavParams
  navigate: (view: ViewId, params?: NavParams) => void
  // command palette
  commandOpen: boolean
  setCommandOpen: (open: boolean) => void
  // notification panel
  notifPanelOpen: boolean
  setNotifPanelOpen: (open: boolean) => void
  // mobile sidebar
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  // theme (kept in sync with next-themes via separate hook, here just for UI)
  theme: 'light' | 'dark' | 'system'
  setTheme: (t: 'light' | 'dark' | 'system') => void
  // dashboard widget visibility & order (personalisation)
  widgets: string[]
  setWidgets: (w: string[]) => void
  hiddenWidgets: string[]
  toggleWidget: (id: string) => void
  resetWidgets: () => void
  // favourites bar
  favourites: string[]
  toggleFavourite: (id: string) => void
}

const DEFAULT_WIDGETS = [
  'weather',
  'quote',
  'upcoming-event',
  'deadline-countdown',
  'latest-news',
  'recent-files',
  'todays-meetings',
  'academic-calendar',
]

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      view: 'landing',
      params: {},
      navigate: (view, params = {}) => {
        set({ view, params })
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'instant' })
        }
      },
      commandOpen: false,
      setCommandOpen: (open) => set({ commandOpen: open }),
      notifPanelOpen: false,
      setNotifPanelOpen: (open) => set({ notifPanelOpen: open }),
      sidebarOpen: false,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      theme: 'system',
      setTheme: (t) => set({ theme: t }),
      widgets: DEFAULT_WIDGETS,
      setWidgets: (w) => set({ widgets: w }),
      hiddenWidgets: [],
      toggleWidget: (id) => {
        const hidden = get().hiddenWidgets
        set({
          hiddenWidgets: hidden.includes(id)
            ? hidden.filter((x) => x !== id)
            : [...hidden, id],
        })
      },
      resetWidgets: () => set({ widgets: DEFAULT_WIDGETS, hiddenWidgets: [] }),
      favourites: ['dashboard', 'projects', 'news', 'analytics'],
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
      partialize: (s) => ({
        theme: s.theme,
        widgets: s.widgets,
        hiddenWidgets: s.hiddenWidgets,
        favourites: s.favourites,
      }),
    }
  )
)
