import { createHmac, randomInt } from 'node:crypto'
import { db } from '@/lib/db'
import { LOGIN_CAPABLE_ROLES, forgetActiveRole } from '@/lib/active-user'
import { hashPassword } from '@/lib/password'
import { SESSION_SECRET } from '@/lib/session'
import { isSecret } from '@/lib/shared-secret'
import { sendToAccount } from '@/lib/telegram'

/* ------------------------------------------------------------------ */
/* A forgotten password: a one-time code goes to the person's own      */
/* Telegram, and with it they choose a new password. The limits are in */
/* the database, so they also hold when the site runs on many servers. */
/*                                                                     */
/* Nothing here tells the browser whether an account exists or has     */
/* Telegram, so both routes give one answer for every such case.       */
/* ------------------------------------------------------------------ */

const CODE_DIGITS = 8
const CODE_MS = 10 * 60_000
/** Wrong tries for one code. */
const MAX_ATTEMPTS = 5
/** Codes for one person in an hour, at least a minute apart. */
const MAX_SENDS = 5
const WINDOW_MS = 60 * 60_000
const PAUSE_MS = 60_000

/**
 * Eight digits can all be tried in a moment, so a plain hash would not hide the
 * code from somebody who can read the database. This one also needs the secret.
 */
const hash = (userId: string, code: string) => createHmac('sha256', SESSION_SECRET).update(`password-reset:${userId}:${code}`).digest('hex')

const canSignIn = (email: string) => ({ email, removedAt: null, role: { in: LOGIN_CAPABLE_ROLES } })

/** Stores the new code, unless this person had too many. Each step is one statement, so requests at the same time cannot pass the limit. */
async function storeCode(userId: string, code: string): Promise<boolean> {
  const now = Date.now()
  const data = { codeHash: hash(userId, code), expiresAt: new Date(now + CODE_MS), attempts: 0, sentAt: new Date(now) }

  const newWindow = await db.passwordReset.updateMany({
    where: { userId, windowStart: { lt: new Date(now - WINDOW_MS) } },
    data: { ...data, sends: 1, windowStart: new Date(now) },
  })
  if (newWindow.count > 0) return true

  const again = await db.passwordReset.updateMany({
    where: { userId, sends: { lt: MAX_SENDS }, sentAt: { lt: new Date(now - PAUSE_MS) } },
    data: { ...data, sends: { increment: 1 } },
  })
  if (again.count > 0) return true

  const first = await db.passwordReset.createMany({ data: { userId, ...data, windowStart: new Date(now) }, skipDuplicates: true })
  return first.count > 0
}

/** Sends a code when this account can sign in and has Telegram connected. Run it after the answer went out: how long it takes would tell. */
export async function sendResetCode(email: string) {
  const account = await db.telegramAccount.findFirst({ where: { user: canSignIn(email) }, select: { userId: true, chatId: true } })
  if (!account) return
  const code = String(randomInt(10 ** CODE_DIGITS)).padStart(CODE_DIGITS, '0')
  if (!(await storeCode(account.userId, code))) return
  await sendToAccount(account, [
    `Your ProjectFlow code is ${code.slice(0, 4)} ${code.slice(4)}`,
    'Type it on the page where you asked for it, and choose a new password. It works once, for 10 minutes.',
    'You did not ask for it? Then do nothing. Never give this code to anybody.',
  ].join('\n\n'))
}

/** Changes the password when the code is right. False for every other case. */
export async function resetPassword(email: string, code: string, password: string): Promise<boolean> {
  const user = canSignIn(email)
  // The try is counted before the code is compared, so many tries at once don't get past the limit.
  const counted = await db.passwordReset.updateMany({
    where: { user, expiresAt: { gt: new Date() }, attempts: { lt: MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  })
  const row = await db.passwordReset.findFirst({ where: { user }, select: { userId: true, codeHash: true } })
  if (counted.count === 0 || !row || !isSecret(hash(row.userId, code), row.codeHash)) return false

  const { userId, codeHash } = row
  const newPassword = hashPassword(password)
  const done = await db.$transaction(async (tx) => {
    // Deleting it is what uses it up, so the same code can't work twice.
    const used = await tx.passwordReset.deleteMany({ where: { userId, codeHash } })
    if (used.count === 0) return false
    // A link to connect Telegram that somebody else made in an old session must not work any more.
    await tx.telegramCode.deleteMany({ where: { userId } })
    const { count } = await tx.user.updateMany({ where: { id: userId, removedAt: null }, data: { password: newPassword, sessionVersion: { increment: 1 } } })
    return count > 0
  })
  if (done) forgetActiveRole(userId)
  return done
}

/** Rows that no limit needs any more. */
export const forgetOldResets = () => db.passwordReset.deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 2 * WINDOW_MS) } } })
