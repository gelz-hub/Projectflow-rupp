import type { ViewId, NavParams } from '@/lib/store'
import type { LucideIcon } from 'lucide-react'
import {
  LayoutDashboard, Users, Building2, FolderKanban, FileText, BarChart3, History, Newspaper, Settings, ClipboardList,
} from 'lucide-react'

export interface AdminNavItem {
  id: ViewId
  label: string
  icon: LucideIcon
  params?: NavParams
}

/**
 * The Admin Portal's navigation — a flat, management-console-style list
 * rather than the User Portal's primary/secondary grouping. Every
 * destination reuses an existing view (some via a `tab` param to deep-link
 * into a specific tab of `AdminView`) — no new pages were built except Audit
 * Logs, which is an honest placeholder (see src/components/views/audit-logs.tsx).
 * The former Coordinator role's "Assign Supervisors" is now the Admin Panel's
 * Supervisors tab. Proposals are view-only for admins: supervisors decide.
 */
export const ADMIN_PORTAL_NAV: AdminNavItem[] = [
  { id: 'admin', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'admin', label: 'Users', icon: Users, params: { tab: 'users' } },
  { id: 'admin', label: 'Supervisors', icon: ClipboardList, params: { tab: 'supervisors' } },
  { id: 'admin', label: 'Faculties', icon: Building2, params: { tab: 'faculties' } },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'proposals', label: 'Proposals', icon: FileText },
  { id: 'admin', label: 'News', icon: Newspaper, params: { tab: 'content' } },
  { id: 'analytics', label: 'Reports', icon: BarChart3 },
  { id: 'audit-logs', label: 'Audit Logs', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
]
