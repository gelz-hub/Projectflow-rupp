// Tells Telegram where the live site is. Run it once after going online:
//   node --env-file=.env scripts/telegram-webhook.mjs https://your-site.vercel.app
// It needs the live site's TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET.
// While a bot has a webhook, a laptop cannot listen with the same bot.
const site = process.argv[2]
const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_WEBHOOK_SECRET: secret } = process.env
if (!site?.startsWith('https://') || !token || !secret) {
  console.error('Give the https:// address of the site, and set TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET.')
  process.exit(1)
}
const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ url: new URL('/api/telegram/webhook', site).href, secret_token: secret, allowed_updates: ['message'] }),
}).catch(() => null)
const json = await res?.json()
console.log(json?.ok ? 'Done. Telegram now calls the live site.' : `Failed: ${json?.description ?? 'Telegram could not be reached'}`)
if (!json?.ok) process.exitCode = 1
