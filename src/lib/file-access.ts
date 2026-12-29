import type { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import type { ServerIdentity } from '@/lib/auth-server'
import { storedStagesFor } from '@/lib/proposal-workflow'
import { fileAddress, type UploadKind } from '@/lib/uploads'

/**
 * Whether somebody may open an uploaded file. They may when it is attached to
 * something they can read: a proposal, a report, a project or a chat. Only an
 * attachment made by the person who uploaded the file counts, so nobody gets
 * into a file by attaching its address to something of their own.
 */
export async function mayOpenFile({ userId, role }: ServerIdentity, file: { path: string; kind: UploadKind; ownerId: string }): Promise<boolean> {
  const { ownerId } = file
  if (file.kind === 'PHOTO' || ownerId === userId) return true

  const url = fileAddress(file.path)
  const admin = role === 'ADMIN'
  const supervisor = role === 'SUPERVISOR'
  const onProject: Prisma.ProjectWhereInput = admin ? {} : supervisor ? { supervisorId: userId } : { members: { some: { studentId: userId } } }
  const projectIds = admin ? [] : (await db.project.findMany({ where: onProject, select: { id: true } })).map((p) => p.id)

  const [proposal, report, projectFile, messages] = await Promise.all([
    db.proposal.findFirst({
      where: {
        fileUrl: url,
        studentId: ownerId,
        ...(!admin && { OR: [{ supervisorId: userId }, { projectId: { in: projectIds }, stage: { in: storedStagesFor('APPROVED') } }] }),
      },
      select: { id: true },
    }),
    // A teammate does not see the report, so they do not see its file.
    admin || supervisor
      ? db.submission.findFirst({
          where: {
            fileUrl: url,
            studentId: ownerId,
            status: { not: 'DRAFT' },
            ...(supervisor && { OR: [{ supervisorId: userId }, { projectId: { in: projectIds } }] }),
          },
          select: { id: true },
        })
      : null,
    db.projectFile.findFirst({
      // addedById is empty when the account of the person who added it was deleted.
      where: { url, OR: [{ addedById: ownerId }, { addedById: null }], project: onProject },
      select: { id: true },
    }),
    db.message.findMany({
      where: { senderId: ownerId, AND: [{ body: { startsWith: '__file:' } }, { body: { contains: `"${url}"` } }] },
      select: { conversationId: true },
    }),
  ])
  if (proposal || report || projectFile) return true
  if (messages.length === 0) return false
  if (admin) return true

  const conversations = await db.conversation.findMany({ where: { id: { in: messages.map((m) => m.conversationId) } }, select: { participants: true } })
  return conversations.some(({ participants }) => {
    try {
      return (JSON.parse(participants) as { id: string }[]).some((p) => p.id === userId)
    } catch {
      return false
    }
  })
}
