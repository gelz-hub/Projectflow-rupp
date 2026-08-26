import type { ViewId } from '@/lib/store'

/**
 * User-facing display label for the `FACULTY` database role (lecturers/
 * professors who appear in the People Directory but can't log in).
 * The internal role value stays `"FACULTY"` everywhere — this is a
 * presentation-only relabel, since users read "Faculty" as an organizational
 * unit (e.g. "Faculty of Engineering") rather than individual teaching staff.
 * Single source of truth so the wording only needs to change in one place.
 */
export const FACULTY_ROLE_LABEL = 'Lecturer'

export interface NavItem {
  id: ViewId
  label: string
  icon: string
  description: string
  group: 'overview' | 'content' | 'workspace' | 'insights'
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'landing', label: 'Home', icon: 'Home', description: 'RUPP home page', group: 'overview' },
  { id: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard', description: 'Personal image-rich dashboard', group: 'overview' },
  { id: 'news', label: 'News & Updates', icon: 'Newspaper', description: 'News, announcements, events hub', group: 'content' },
  { id: 'gallery', label: 'Gallery', icon: 'Images', description: 'RUPP photo gallery', group: 'content' },
  // Student-only
  { id: 'my-projects', label: 'My Projects', icon: 'FolderKanban', description: 'Projects you are working on', group: 'workspace' },
  // Supervisor-only
  { id: 'review-queue', label: 'Review Queue', icon: 'ClipboardCheck', description: 'Pending approvals', group: 'workspace' },
  { id: 'my-students', label: 'My Students', icon: 'Users', description: 'Students you supervise', group: 'workspace' },
  // Admin-only
  { id: 'admin', label: 'Admin Panel', icon: 'ShieldCheck', description: 'Campus administration', group: 'overview' },
  // Shared
  { id: 'proposals', label: 'Proposals', icon: 'FileText', description: 'Project proposal workflow', group: 'workspace' },
  { id: 'messages', label: 'Messages', icon: 'MessageSquare', description: 'Direct messages with students, supervisors, and staff', group: 'overview' },
  { id: 'departments', label: 'Faculties', icon: 'Building2', description: 'RUPP faculties & institutes', group: 'workspace' },
  { id: 'students', label: 'People', icon: 'Users', description: 'Directory of students, supervisors, and faculty', group: 'workspace' },
  { id: 'projects', label: 'Projects', icon: 'FolderKanban', description: 'Research project showcase', group: 'workspace' },
  { id: 'analytics', label: 'Analytics', icon: 'BarChart3', description: 'Contribution graphs & insights', group: 'insights' },
  { id: 'calendar', label: 'Calendar', icon: 'CalendarDays', description: 'University calendar', group: 'workspace' },
  { id: 'meetings', label: 'Meetings', icon: 'Video', description: 'Meeting management', group: 'workspace' },
  { id: 'notifications', label: 'Notifications', icon: 'Bell', description: 'Notification center', group: 'overview' },
]

export const NAV_GROUPS: { id: NavItem['group']; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'content', label: 'Content' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'insights', label: 'Insights' },
]

export const CONTENT_TYPES = [
  { id: 'NEWS', label: 'News', color: 'emerald' },
  { id: 'ANNOUNCEMENT', label: 'Announcements', color: 'amber' },
  { id: 'EVENT', label: 'Events', color: 'rose' },
  { id: 'RESEARCH', label: 'Research', color: 'violet' },
  { id: 'SCHOLARSHIP', label: 'Scholarships', color: 'cyan' },
  { id: 'SEMINAR', label: 'Seminars', color: 'orange' },
  { id: 'WORKSHOP', label: 'Workshops', color: 'pink' },
  { id: 'ACADEMIC_CALENDAR', label: 'Academic Calendar', color: 'slate' },
  { id: 'COMPETITION', label: 'Competitions', color: 'lime' },
] as const

export const GALLERY_CATEGORIES = [
  'CAMPUS',
  'EVENTS',
  'GRADUATION',
  'LABORATORIES',
  'HACKATHONS',
  'CLASSROOMS',
  'WORKSHOPS',
  'RESEARCH_LABS',
] as const

export const PROJECT_STATUS = {
  IN_PROGRESS: { label: 'In Progress', color: 'info' },
  UNDER_REVIEW: { label: 'Under Review', color: 'warning' },
  COMPLETED: { label: 'Completed', color: 'success' },
  OVERDUE: { label: 'Overdue', color: 'destructive' },
} as const

export const NOTIF_PRIORITY = {
  URGENT: { label: 'Urgent', color: 'destructive' },
  IMPORTANT: { label: 'Important', color: 'warning' },
  NORMAL: { label: 'Normal', color: 'info' },
} as const

export const RSVP_DOT: Record<string, string> = {
  YES: 'bg-success',
  MAYBE: 'bg-warning',
  NO: 'bg-destructive',
}
