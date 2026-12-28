import { NextRequest, NextResponse } from 'next/server'
import { isSecret } from '@/lib/shared-secret'
import { handleUpdate, telegramReady } from '@/lib/telegram'

/** POST /api/telegram/webhook: Telegram calls this on the live site. It proves itself with the secret header. */
export async function POST(req: NextRequest) {
  if (!telegramReady() || !isSecret(req.headers.get('x-telegram-bot-api-secret-token'), process.env.TELEGRAM_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: 'Not allowed' }, { status: 401 })
  }
  const update = await req.json().catch(() => null)
  try {
    if (update) await handleUpdate(update)
  } catch (err) {
    // Still 200: Telegram repeats a message that failed, and the code in it is used up.
    console.error('[telegram] could not answer a message:', err instanceof Error ? err.message : err)
  }
  return NextResponse.json({ ok: true })
}
