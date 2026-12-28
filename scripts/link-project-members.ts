import { db } from '../src/lib/db'

/**
 * Seed data lists a project's students by name in `teamMembers`. This adds the
 * matching ProjectMember rows, skipping a name that several students share.
 */
export async function linkProjectMembers(projects: { id: string; teamMembers: string }[]) {
  const students = await db.user.findMany({ where: { role: 'STUDENT' }, select: { id: true, name: true } })
  const idsByName = new Map<string, string[]>()
  for (const s of students) idsByName.set(s.name, [...(idsByName.get(s.name) ?? []), s.id])

  const members: { projectId: string; studentId: string }[] = []
  for (const p of projects) {
    const names = (JSON.parse(p.teamMembers) as { name: string }[]).map((m) => m.name)
    if (names.length > 1) await db.project.update({ where: { id: p.id }, data: { teamType: 'TEAM' } })
    for (const name of names) {
      const ids = idsByName.get(name) ?? []
      if (ids.length === 1) members.push({ projectId: p.id, studentId: ids[0] })
    }
  }
  await db.projectMember.createMany({ data: members, skipDuplicates: true })
}
