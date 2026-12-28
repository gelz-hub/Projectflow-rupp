import { runDailyJob } from '@/lib/daily-job'
import { TelegramError, callTelegram, handleUpdate, type TelegramUpdate } from '@/lib/telegram'

/* ------------------------------------------------------------------ */
/* For a computer without a public address, such as your own laptop.   */
/* Telegram cannot call it, so it asks Telegram for new messages, and  */
/* it runs the daily job itself every hour. On Vercel the webhook and  */
/* vercel.json do these two things instead.                            */
/* ------------------------------------------------------------------ */

const WAIT_SECONDS = 25
const HOUR_MS = 3_600_000
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function poll() {
  let offset: number | undefined
  let told = ''
  for (;;) {
    try {
      const updates = await callTelegram<TelegramUpdate[]>('getUpdates', { offset, timeout: WAIT_SECONDS, allowed_updates: ['message'] }, (WAIT_SECONDS + 10) * 1000)
      told = ''
      for (const update of updates) {
        offset = update.update_id + 1
        await handleUpdate(update).catch((err) => console.error('[telegram] could not answer a message:', err instanceof Error ? err.message : err))
      }
    } catch (err) {
      // 409: another copy of the app uses this bot, or it has a webhook. A webhook
      // is never removed from here, because the live site may need it.
      const message = err instanceof Error ? err.message : String(err)
      if (message !== told) console.error('[telegram]', message)
      told = message
      if (err instanceof TelegramError && (err.status === 401 || err.status === 404)) {
        console.error('[telegram] The token is wrong. Correct TELEGRAM_BOT_TOKEN in .env and start the app again.')
        return
      }
      await pause(15_000)
    }
  }
}

const state = globalThis as unknown as { telegramPolling?: boolean }

export function startPolling() {
  if (state.telegramPolling) return
  state.telegramPolling = true
  console.log('[telegram] listening for messages to the bot')
  void poll()
  const daily = () => void runDailyJob().catch((err) => console.error('[daily job] failed:', err))
  daily()
  setInterval(daily, HOUR_MS)
}
