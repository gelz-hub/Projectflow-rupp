import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json({ ok: true, message: 'Use scripts/seed.ts to seed the database.' })
}
