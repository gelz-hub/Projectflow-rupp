import { createHash, randomBytes } from 'node:crypto'
import { after } from 'next/server'
import { db } from '@/lib/db'

/* ------------------------------------------------------------------ */
/* Telegram: the same notifications as the bell, on a person's phone.  */
/*                                                                     */
/* Only people who connected their own Telegram ever get a message.    */
/* Messages leave ProjectFlow, so a notification must never contain a  */
/* score, feedback or another private text: it only says where to look.*/
/*                                                                     */
/* TELEGRAM_BOT_TOKEN in .env turns this on. Never log a request URL:  */
/* the token is part of it.                                            */
/* ------------------------------------------------------------------ */

const DAY_MS = 86_400_000
const CODE_MINUTES = 10
/** Something older than this is no longer news. */
const MAX_AGE_MS = 2 * DAY_MS
/** Telegram refuses messages of more than 4096 letters. */
const MAX_TEXT = 3500

export const telegramReady = () => !!process.env.TELEGRAM_BOT_TOKEN

/** `status` is 0 when Telegram could not be reached. */
export class TelegramError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export async function callTelegram<T>(method: string, body: object = {}, timeoutMs = 10_000): Promise<T> {
  // TELEGRAM_API_URL is for tests, which use a pretend Telegram.
  const base = process.env.TELEGRAM_API_URL || 'https://api.telegram.org'
  let res: Response
  try {
    res = await fetch(`${base}/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch {
    throw new TelegramError(0, `${method}: Telegram could not be reached`)
  }
  const json = await res.json().catch(() => null)
  if (!json?.ok) throw new TelegramError(res.status, `${method}: ${json?.description ?? res.status}`)
  return json.result as T
}

/* ---------- Connecting ---------- */

let botName: string | undefined

async function botUsername(): Promise<string> {
  botName ??= (await callTelegram<{ username: string }>('getMe')).username
  return botName
}

const hash = (code: string) => createHash('sha256').update(code).digest('hex')

/**
 * A link that opens the bot. The code in it works once, for ten minutes, and
 * only its hash is stored. Whoever presses Start with it gets this person's
 * notifications, so it is only ever given to the signed-in person.
 */
export async function createConnectLink(userId: string): Promise<string> {
  const username = await botUsername()
  const code = randomBytes(24).toString('base64url')
  const data = { codeHash: hash(code), expiresAt: new Date(Date.now() + CODE_MINUTES * 60_000) }
  await db.telegramCode.upsert({ where: { userId }, create: { userId, ...data }, update: data })
  return `https://t.me/${username}?start=${code}`
}

export async function disconnect(userId: string) {
  await db.telegramCode.deleteMany({ where: { userId } })
  await db.telegramAccount.deleteMany({ where: { userId } })
}

async function connect(chatId: string, code: string): Promise<string> {
  const codeHash = hash(code)
  const row = await db.telegramCode.findUnique({ where: { codeHash }, include: { user: { select: { name: true, removedAt: true } } } })
  // Deleting it is what uses it up, so the same code can't work twice.
  const { count } = await db.telegramCode.deleteMany({ where: { codeHash, expiresAt: { gt: new Date() } } })
  if (!row || row.user.removedAt || count === 0) return 'This link is old or was already used. Open ProjectFlow, go to Settings and press Connect Telegram again.'
  // One Telegram chat belongs to one ProjectFlow account, and the newest wins.
  await db.$transaction([
    db.telegramAccount.deleteMany({ where: { OR: [{ chatId }, { userId: row.userId }] } }),
    db.telegramAccount.create({ data: { userId: row.userId, chatId } }),
  ])
  return `Connected. This chat now gets the ProjectFlow notifications of ${row.user.name}. Send /stop to end them.`
}

export interface TelegramUpdate { update_id: number; message?: { text?: string; chat: { id: number; type: string } } }

/** Answers one message that somebody sent to the bot. */
export async function handleUpdate(update: TelegramUpdate) {
  const message = update.message
  // In a group everybody would read the notifications.
  if (!message || message.chat?.type !== 'private') return
  const chatId = String(message.chat.id)
  const [command, code] = (message.text ?? '').trim().split(/\s+/)

  let reply = 'I send your ProjectFlow notifications. To connect, open ProjectFlow, go to Settings and press Connect Telegram. Send /stop to end them.'
  if (command === '/start' && code) reply = await connect(chatId, code)
  else if (command === '/stop') {
    const { count } = await db.telegramAccount.deleteMany({ where: { chatId } })
    reply = count > 0 ? 'Disconnected. You get no more messages here.' : 'This chat is not connected to ProjectFlow.'
  }
  await callTelegram('sendMessage', { chat_id: chatId, text: reply })
}

/* ---------- Sending ---------- */

/** Everything new goes in one message, so nobody's phone buzzes ten times. */
function messageText(rows: { actorName: string; type: string; message: string }[]): string {
  const lines = rows.map((n) => (n.type === 'DEADLINE' && n.actorName === 'Deadline' ? n.message : `${n.actorName} ${n.message}`))
  const shown: string[] = []
  for (const line of lines) {
    if (shown.join('\n\n').length + line.length > MAX_TEXT) break
    shown.push(line)
  }
  if (shown.length < lines.length) shown.push(`And ${lines.length - shown.length} more in ProjectFlow.`)
  if (process.env.APP_URL) shown.push(process.env.APP_URL)
  return shown.join('\n\n')
}

/**
 * Sends one text to a connected chat. False when Telegram could not take it now.
 * Somebody who blocked the bot or deleted the chat is disconnected.
 */
export async function sendToAccount(account: { userId: string; chatId: string }, text: string): Promise<boolean> {
  try {
    await callTelegram('sendMessage', { chat_id: account.chatId, text, link_preview_options: { is_disabled: true } })
    return true
  } catch (err) {
    const gone = err instanceof TelegramError && (err.status === 403 || (err.status === 400 && /chat not found/i.test(err.message)))
    if (gone) await db.telegramAccount.deleteMany({ where: { userId: account.userId, chatId: account.chatId } })
    console.error('[telegram]', err instanceof Error ? err.message : err)
    return false
  }
}

/** Sends this person what they have not been sent yet. Returns how many notifications went out. */
export async function deliverTelegram(userId: string): Promise<number> {
  if (!telegramReady()) return 0
  const account = await db.telegramAccount.findUnique({ where: { userId }, include: { user: { select: { removedAt: true } } } })
  if (!account || account.user.removedAt) return 0

  // Marking them first means that two deliveries at once never send the same one.
  const oldest = new Date(Math.max(account.connectedAt.getTime(), Date.now() - MAX_AGE_MS))
  const rows = await db.notification.updateManyAndReturn({
    where: { recipientId: userId, telegramAt: null, archived: false, createdAt: { gte: oldest } },
    data: { telegramAt: new Date() },
    select: { id: true, actorName: true, type: true, message: true, createdAt: true },
  })
  if (rows.length === 0) return 0
  rows.sort((a, b) => +a.createdAt - +b.createdAt)

  if (await sendToAccount(account, messageText(rows))) return rows.length
  // The next delivery tries these again, if this person is still connected.
  await db.notification.updateMany({ where: { id: { in: rows.map((r) => r.id) } }, data: { telegramAt: null } })
  return 0
}

/** Delivers after the answer has gone to the browser, so a slow Telegram never slows ProjectFlow. */
export function queueTelegram(userIds: string[]) {
  if (!telegramReady() || userIds.length === 0) return
  const work = async () => {
    for (const id of new Set(userIds)) await deliverTelegram(id).catch((err) => console.error('[telegram] delivery failed:', err))
  }
  try {
    after(work)
  } catch {
    void work() // Not inside a request.
  }
}
