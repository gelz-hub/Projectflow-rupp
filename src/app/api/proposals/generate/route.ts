import { NextRequest, NextResponse } from 'next/server'
import { execFile } from 'child_process'
import { promisify } from 'util'
import { mkdir, mkdtemp, readFile, rm } from 'fs/promises'
import { existsSync } from 'fs'
import { tmpdir } from 'os'
import path from 'path'
import { requireRole, isServerIdentity } from '@/lib/auth-server'

/* ------------------------------------------------------------------ */
/* Proposal DOCX generator endpoint                                    */
/*   GET /api/proposals/generate → RUPP_ProjectFlow_Proposal.docx      */
/*                                                                     */
/* Auth-gated. Runs scripts/generate-proposal.js in a child process    */
/* asynchronously (execFile, not execFileSync) so a request never      */
/* blocks the Node event loop. If the script isn't bundled (standalone */
/* output) it returns 501 instead of a 500.                            */
/*                                                                     */
/* The script writes to download/ in the folder it runs in. That is a  */
/* temporary folder of its own, because Vercel allows writing nowhere  */
/* else and two people may ask at the same moment.                     */
/* ------------------------------------------------------------------ */

const pExecFile = promisify(execFile)

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const SCRIPT_PATH = path.join(process.cwd(), 'scripts', 'generate-proposal.js')

export async function GET(req: NextRequest) {
  const identity = requireRole(req, ['STUDENT', 'SUPERVISOR', 'ADMIN'])
  if (!isServerIdentity(identity)) return identity

  let folder: string | undefined
  try {
    if (!existsSync(SCRIPT_PATH)) {
      return NextResponse.json(
        { error: 'The proposal template generator is not available in this deployment.' },
        { status: 501 }
      )
    }

    folder = await mkdtemp(path.join(tmpdir(), 'proposal-'))
    const outputPath = path.join(folder, 'download', 'RUPP_ProjectFlow_Proposal.docx')
    await mkdir(path.dirname(outputPath))

    // process.execPath is the running Node/Bun binary — always present, no
    // node_modules/.bin/bun probing.
    await pExecFile(process.execPath, [SCRIPT_PATH], { cwd: folder, timeout: 45_000 })

    if (!existsSync(outputPath)) {
      return NextResponse.json({ error: 'Generation produced no file.' }, { status: 500 })
    }

    const fileBuffer = await readFile(outputPath)
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': 'attachment; filename="RUPP_ProjectFlow_Proposal.docx"',
        'Content-Length': fileBuffer.byteLength.toString(),
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    console.error('[proposals/generate] error:', err)
    return NextResponse.json({ error: 'Failed to generate the proposal document.' }, { status: 500 })
  } finally {
    if (folder) await rm(folder, { recursive: true, force: true }).catch(() => {})
  }
}
