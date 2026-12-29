/* What GET /api/projects/[id]/files sends. Shared by the server and the screens. */

export const MAX_FILE_NAME = 120

/** A file somebody added to the project itself. */
export interface ProjectFileItem { id: string; name: string; url: string; addedByName: string; createdAt: string; canRemove: boolean }

/** A file that was sent with the proposal or a report. It is changed there, not here. */
export interface SentFile { key: string; from: string; name: string | null; url: string; sentAt: string }

export interface ProjectFiles { items: ProjectFileItem[]; sent: SentFile[]; canAdd: boolean }
