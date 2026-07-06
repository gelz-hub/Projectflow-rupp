import { NextRequest, NextResponse } from 'next/server'
import { execFileSync } from 'child_process'
import { readFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'

/* ------------------------------------------------------------------ */
/* Proposal DOCX generator endpoint                                    */
/* ------------------------------------------------------------------ */
/* Runs scripts/generate-proposal.js (which uses the `docx` library to
 * build a full 9-chapter FYP proposal) and returns the generated
 * .docx file as a downloadable attachment.
 *
 *   GET  /api/proposals/generate  → streams RUPP_ProjectFlow_Proposal.docx
 *
 * The script writes to download/RUPP_ProjectFlow_Proposal.docx, then
 * this route reads it and returns it with Content-Disposition: attachment.
 * ------------------------------------------------------------------ */

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const SCRIPT_PATH = path.join(process.cwd(), 'scripts', 'generate-proposal.js')
const OUTPUT_PATH = path.join(process.cwd(), 'download', 'RUPP_ProjectFlow_Proposal.docx')
const DOWNLOAD_DIR = path.join(process.cwd(), 'download')

export async function GET(req: NextRequest) {
  try {
    // Ensure the download directory exists
    if (!existsSync(DOWNLOAD_DIR)) {
      await mkdir(DOWNLOAD_DIR, { recursive: true })
    }

    // Run the generator script (synchronous — takes ~1-2s)
    // Use bun if available, fall back to node
    const runner = existsSync(path.join(process.cwd(), 'node_modules', '.bin', 'bun')) ? 'bun' : 'node'
    execFileSync(runner, [SCRIPT_PATH], {
      cwd: process.cwd(),
      timeout: 45000,
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf-8',
    })

    // Read the generated file
    if (!existsSync(OUTPUT_PATH)) {
      return NextResponse.json(
        { error: 'Proposal generation failed — output file not found.' },
        { status: 500 }
      )
    }

    const fileBuffer = await readFile(OUTPUT_PATH)

    // Return as a downloadable .docx attachment
    const filename = 'RUPP_ProjectFlow_Proposal.docx'
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': fileBuffer.byteLength.toString(),
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    })
  } catch (err) {
    console.error('[proposals/generate] error:', err)
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json(
      { error: 'Failed to generate proposal', description: message },
      { status: 500 }
    )
  }
}
