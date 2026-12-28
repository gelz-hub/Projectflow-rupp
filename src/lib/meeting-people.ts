import type { ServerIdentity } from '@/lib/auth-server'
import { parseJson } from '@/lib/utils'

/**
 * One person in a meeting, stored as JSON in Meeting.participants. `id` is the
 * user id and the only thing access depends on: names can be changed by anyone.
 * Old rows got their ids from the migration 20261229040000_people_by_id.
 */
export interface MeetingPerson { id?: string; name: string; avatar?: string | null; rsvp: string }

export function meetingPeople(participants: string | null | undefined): MeetingPerson[] {
  const people = parseJson<unknown>(participants, [])
  return Array.isArray(people) ? people.filter((p): p is MeetingPerson => !!p && typeof p === 'object') : []
}

export const isInMeeting = (identity: ServerIdentity, participants: string | null | undefined) =>
  meetingPeople(participants).some((p) => p.id === identity.userId)

/** The people in a meeting, and the admin office, can open it. Others are told that it does not exist. */
export const canOpenMeeting = (identity: ServerIdentity, participants: string | null | undefined) =>
  identity.role === 'ADMIN' || isInMeeting(identity, participants)
