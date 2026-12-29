import { db } from '@/lib/db'
import type { Role } from '@/lib/store'
import { createDueReminders } from '@/lib/deadline-reminders'
import { forgetOldResets } from '@/lib/password-reset'
import { deliverTelegram, telegramReady } from '@/lib/telegram'

const AT_ONCE = 5

/**
 * Makes the reminders of everybody who connected Telegram and sends them.
 * Without this, a person who never opens ProjectFlow would never be reminded.
 * It can run at any time and as often as you like: a reminder has a fixed id
 * and is sent once.
 */
export async function runDailyJob() {
  if (!telegramReady()) return { people: 0, sent: 0, failed: 0 }
  const accounts = await db.telegramAccount.findMany({ where: { user: { removedAt: null } }, select: { userId: true, user: { select: { role: true } } } })
  await db.telegramCode.deleteMany({ where: { expiresAt: { lt: new Date() } } })
  await forgetOldResets()
  let sent = 0
  let failed = 0
  for (let i = 0; i < accounts.length; i += AT_ONCE) {
    await Promise.all(
      accounts.slice(i, i + AT_ONCE).map(async ({ userId, user }) => {
        try {
          await createDueReminders({ userId, role: user.role as Role })
          sent += await deliverTelegram(userId)
        } catch (err) {
          failed++
          console.error('[daily job] failed for one person:', err)
        }
      })
    )
  }
  return { people: accounts.length, sent, failed }
}
