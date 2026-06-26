import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST() {
  return NextResponse.json({ ok: true, message: 'Use scripts/seed.ts to seed the database.' })
}
