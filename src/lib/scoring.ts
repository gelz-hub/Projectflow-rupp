/* ------------------------------------------------------------------ */
/* Scoring rules, shared by the API and the screens.                   */
/*                                                                     */
/* Only the project's supervisor gives scores. For a team, they choose */
/* one shared score or a score for each student.                       */
/* ------------------------------------------------------------------ */

export interface ScorePart {
  id: string
  label: string
  maxPoints: number
}

/**
 * RUPP has no official score parts: each supervisor decides them for each
 * project. A project starts with these, until its supervisor changes them.
 */
export const STARTING_SCORE_PARTS: ScorePart[] = [
  { id: 'report', label: 'Report', maxPoints: 30 },
  { id: 'product', label: 'Working product', maxPoints: 40 },
  { id: 'presentation', label: 'Presentation', maxPoints: 20 },
  { id: 'teamwork', label: 'Teamwork', maxPoints: 10 },
]

export const MAX_SCORE_PARTS = 12

/** Checks and tidies a list of parts. Returns the list, or a message for the supervisor. */
export function checkScoreParts(value: unknown): ScorePart[] | { error: string } {
  if (!Array.isArray(value) || value.length === 0) return { error: 'Add at least one score part' }
  if (value.length > MAX_SCORE_PARTS) return { error: `Use at most ${MAX_SCORE_PARTS} score parts` }
  const parts: ScorePart[] = []
  const ids = new Set<string>()
  const labels = new Set<string>()
  for (const raw of value as Partial<ScorePart>[]) {
    const label = typeof raw?.label === 'string' ? raw.label.trim() : ''
    if (!label) return { error: 'Give every score part a name' }
    if (label.length > 60) return { error: 'Keep the name of a score part under 60 characters' }
    if (labels.has(label.toLowerCase())) return { error: `"${label}" is in the list twice` }
    if (typeof raw.id !== 'string' || !/^[\w-]{1,40}$/.test(raw.id) || ids.has(raw.id)) return { error: 'Invalid score part' }
    const maxPoints = typeof raw.maxPoints === 'number' ? roundPoints(raw.maxPoints) : NaN
    if (!(maxPoints > 0 && maxPoints <= 1000)) return { error: `${label} must be worth more than 0 points, and at most 1000` }
    ids.add(raw.id)
    labels.add(label.toLowerCase())
    parts.push({ id: raw.id, label, maxPoints })
  }
  return parts
}

/** A project's score parts, as stored in Project.scoreParts. */
export function projectScoreParts(stored: unknown): ScorePart[] {
  const parts = checkScoreParts(stored)
  return 'error' in parts ? STARTING_SCORE_PARTS : parts
}

export type TeamType = 'SOLO' | 'TEAM'
export type ScoringMode = 'SHARED' | 'INDIVIDUAL'

export interface TeamSetup {
  teamType: TeamType
  memberIds: string[]
  scoringMode: ScoringMode
}

export interface Member {
  id: string
  name: string
  avatar: string | null
}

export interface ScoreEntryData {
  /** null when the whole team shares the score. */
  studentId: string | null
  part: string
  label: string
  maxPoints: number
  points: number | null
  comment: string | null
}

export interface ScoreSheet {
  mode: ScoringMode
  message: string | null
  scoredByName: string
  publishedAt: string | null
  entries: ScoreEntryData[]
}

/** Response of GET /api/projects/[id]/score. */
export interface ScoreResponse {
  project: { id: string; title: string; teamType: TeamType; scoringMode: ScoringMode; supervisorName: string }
  members: Member[]
  canScore: boolean
  /** The parts this project is scored on now. A published score keeps its own copy. */
  parts: ScorePart[]
  score: ScoreSheet | null
}

/** Points are kept to one decimal. */
export function roundPoints(n: number): number {
  return Math.round(n * 10) / 10
}

export function sumPoints(entries: { points: number | null }[]): number {
  return roundPoints(entries.reduce((sum, e) => sum + (e.points ?? 0), 0))
}

export function sumMax(parts: { maxPoints: number }[]): number {
  return roundPoints(parts.reduce((sum, p) => sum + p.maxPoints, 0))
}

/** A solo project always has one personal score, whatever was stored before. */
export function effectiveMode(teamType: string, scoringMode: string): ScoringMode {
  return teamType === 'TEAM' && scoringMode === 'SHARED' ? 'SHARED' : 'INDIVIDUAL'
}

/** Checks a team choice. Returns a message for the supervisor, or null if it is fine. */
export function teamSetupProblem(setup: Partial<TeamSetup> | null | undefined): string | null {
  if (setup?.teamType !== 'SOLO' && setup?.teamType !== 'TEAM') return 'Choose solo or team'
  if (!Array.isArray(setup.memberIds) || setup.memberIds.some((id) => typeof id !== 'string')) return 'Choose the students'
  const count = new Set(setup.memberIds).size
  if (setup.teamType === 'SOLO' && count !== 1) return 'A solo project needs exactly one student'
  if (setup.teamType === 'TEAM' && count < 2) return 'A team needs at least two students'
  if (setup.teamType === 'TEAM' && setup.scoringMode !== 'SHARED' && setup.scoringMode !== 'INDIVIDUAL') {
    return 'Choose how to score the team'
  }
  return null
}
