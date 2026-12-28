import type { ViewId, Role } from '@/lib/store'
import type { LucideIcon } from 'lucide-react'
import {
  LayoutDashboard, FolderKanban, Users, FileText, Video, CalendarDays, Bell, UserCircle,
  Newspaper, Images, Building2, BarChart3, MessageSquare, ClipboardCheck, ClipboardList, Settings,
} from 'lucide-react'

export interface PortalNavItem {
  id: ViewId
  label: string
  icon: LucideIcon
  /** For 'student-profile': navigate to the logged-in user's own profile. */
  ownProfile?: boolean
}

/**
 * The User Portal's primary navigation, curated per role to match how a
 * Student or Supervisor actually works day-to-day. Every one of these views
 * remains fully governed by the existing `canAccess()`/`ROLE_VIEWS` checks —
 * this list only controls what's *shown first*, not what's *reachable*.
 */
export function userPortalPrimaryNav(role: Role | null): PortalNavItem[] {
  const dashboard: PortalNavItem = { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }
  const proposal: PortalNavItem = { id: 'proposals', label: role === 'SUPERVISOR' ? 'Proposal Reviews' : 'Proposal', icon: FileText }
  const reports: PortalNavItem = { id: 'reports', label: 'Progress Reports', icon: ClipboardList }
  const meetings: PortalNavItem = { id: 'meetings', label: 'Meetings', icon: Video }
  const calendar: PortalNavItem = { id: 'calendar', label: 'Calendar', icon: CalendarDays }
  const notifications: PortalNavItem = { id: 'notifications', label: 'Notifications', icon: Bell }
  const profile: PortalNavItem = { id: 'student-profile', label: 'Profile', icon: UserCircle, ownProfile: true }

  if (role === 'SUPERVISOR') {
    return [
      dashboard,
      { id: 'my-students', label: 'Assigned Students', icon: Users },
      proposal,
      reports,
      meetings,
      calendar,
      notifications,
      profile,
    ]
  }

  // Default to the Student layout (also used when role is not yet known).
  return [
    dashboard,
    { id: 'my-projects', label: 'My Project', icon: FolderKanban },
    proposal,
    reports,
    meetings,
    calendar,
    notifications,
    profile,
  ]
}

/**
 * Everything else Student/Supervisor can already reach today, grouped as
 * secondary navigation so the primary list above stays focused on the
 * requested per-role menu without removing any existing functionality.
 */
export function userPortalMoreNav(role: Role | null): PortalNavItem[] {
  const shared: PortalNavItem[] = [
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'departments', label: 'Faculties', icon: Building2 },
    { id: 'students', label: 'People', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'news', label: 'News & Updates', icon: Newspaper },
    { id: 'gallery', label: 'Gallery', icon: Images },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]
  if (role === 'SUPERVISOR') {
    return [{ id: 'review-queue', label: 'Review Queue', icon: ClipboardCheck }, ...shared]
  }
  return shared
}
