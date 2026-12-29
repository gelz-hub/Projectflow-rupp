import { db } from '@/lib/db'
import { queueTelegram } from '@/lib/telegram'

/* ------------------------------------------------------------------ */
/* Server-side helpers that actually WRITE Notification + Activity     */
/* rows. Before this existed no code path created either, so the bell, */
/* the notification centre, the dashboard activity feed and the        */
/* analytics heatmap were all frozen to whatever the seed inserted.    */
/*                                                                     */
/* Every call is best-effort: a notification failure must never break  */
/* the primary action (submitting a report, approving a proposal…),    */
/* so callers wrap these in try/catch or `.catch(() => {})`.           */
/* ------------------------------------------------------------------ */

type NotifType = 'MENTION' | 'ASSIGNMENT' | 'COMMENT' | 'APPROVAL' | 'DEADLINE' | 'SYSTEM'
type NotifPriority = 'URGENT' | 'IMPORTANT' | 'NORMAL'

/**
 * Tells one person something, in the app and in their Telegram if they connected
 * it. Keep scores, feedback and other private texts out of `message`. With
 * nobody to tell (null) it does nothing.
 */
export async function notify(opts: {
  recipientId: string | null
  actorId?: string | null
  actorName: string
  actorAvatar?: string | null
  message: string
  type: NotifType
  priority?: NotifPriority
  link?: string | null
}) {
  if (!opts.recipientId) return null
  const item = await db.notification.create({
    data: {
      recipientId: opts.recipientId,
      actorId: opts.actorId ?? null,
      actorName: opts.actorName,
      actorAvatar: opts.actorAvatar ?? null,
      message: opts.message,
      type: opts.type,
      priority: opts.priority ?? 'NORMAL',
      link: opts.link ?? null,
    },
  })
  queueTelegram([opts.recipientId])
  return item
}

/** Tells every student on a project about its deadlines. A failure is logged, never thrown. */
export async function notifyMembers(projectId: string, actorId: string, message: string) {
  try {
    const [actor, members] = await Promise.all([
      db.user.findUnique({ where: { id: actorId }, select: { name: true, avatar: true } }),
      db.projectMember.findMany({ where: { projectId }, select: { studentId: true } }),
    ])
    await Promise.all(
      members.map((m) =>
        notify({
          recipientId: m.studentId, actorId, actorName: actor?.name ?? 'Your supervisor', actorAvatar: actor?.avatar,
          message, type: 'DEADLINE', priority: 'IMPORTANT', link: '/my-projects',
        })
      )
    )
  } catch (err) {
    console.error('[notify] project members failed:', err)
  }
}

type ActivityVerb = 'SUBMITTED' | 'UPLOADED' | 'APPROVED' | 'COMMENTED' | 'REJECTED' | 'SCHEDULED' | 'COMPLETED'

export async function logActivity(opts: {
  actorId?: string | null
  actorName: string
  actorAvatar?: string | null
  verb: ActivityVerb
  objectName: string
  objectLink?: string | null
  context?: string | null
}) {
  return db.activity.create({
    data: {
      actorId: opts.actorId ?? null,
      actorName: opts.actorName,
      actorAvatar: opts.actorAvatar ?? null,
      verb: opts.verb,
      objectName: opts.objectName,
      objectLink: opts.objectLink ?? null,
      context: opts.context ?? null,
      iconType: 'ACTIVITY',
    },
  })
}
