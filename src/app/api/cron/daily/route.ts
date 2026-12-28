import { NextRequest, NextResponse } from 'next/server'
import { runDailyJob } from '@/lib/daily-job'
import { isSecret } from '@/lib/shared-secret'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** GET /api/cron/daily: Vercel calls this once a day (see vercel.json) and sends CRON_SECRET. */
export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? null
  if (!isSecret(token, process.env.CRON_SECRET)) return NextResponse.json({ error: 'Not allowed' }, { status: 401 })
  return NextResponse.json(await runDailyJob())
}
