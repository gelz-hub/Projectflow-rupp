/** Next.js runs this once when the server starts. */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const listening = process.env.TELEGRAM_BOT_TOKEN && !process.env.VERCEL && process.env.NEXT_PHASE !== 'phase-production-build'
    if (!listening) return
    const { startPolling } = await import('@/lib/telegram-polling')
    startPolling()
  }
}
