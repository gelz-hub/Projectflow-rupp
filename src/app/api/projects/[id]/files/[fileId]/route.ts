import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { projectAccess } from '@/lib/project-access'

/**
 * DELETE /api/projects/[id]/files/[fileId] — the supervisor, or the student who
 * added it. Only the line in the list goes: the same uploaded file may also be
 * part of a report or a proposal.
 */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string; fileId: string }> }) {
  const { id, fileId } = await params
  const access = await projectAccess(req, id, ['supervisor', 'member'], 'Only the students and the supervisor of this project can remove files')
  if (access instanceof NextResponse) return access
  const file = await db.projectFile.findFirst({ where: { id: fileId, projectId: id }, select: { addedById: true } })
  if (file && access.part === 'member' && file.addedById !== access.identity.userId) {
    return NextResponse.json({ error: 'You can only remove files you added' }, { status: 403 })
  }
  await db.projectFile.deleteMany({ where: { id: fileId, projectId: id } })
  return NextResponse.json({ ok: true })
}
