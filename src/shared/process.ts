import { spawn } from 'node:child_process'

const MAX_OUTPUT_BYTES = 1_000_000
const PROCESS_TIMEOUT_MS = 300_000

export interface ProcessResult {
  readonly exitCode: number
  readonly stdout: string
  readonly stderr: string
}

export type ProcessRunner = (
  program: string,
  args: readonly string[],
  cwd?: string
) => Promise<ProcessResult>

function appendWithinLimit(current: string, chunk: Buffer): string {
  if (Buffer.byteLength(current) >= MAX_OUTPUT_BYTES) {
    return current
  }
  return current + chunk.toString('utf8').slice(0, MAX_OUTPUT_BYTES - Buffer.byteLength(current))
}

export const runProcess: ProcessRunner = async (program, args, cwd) =>
  new Promise<ProcessResult>((resolve, reject) => {
    const child = spawn(program, [...args], {
      ...(cwd === undefined ? {} : { cwd }),
      env: process.env,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe']
    })
    let stdout = ''
    let stderr = ''
    const timeout = setTimeout(() => child.kill('SIGTERM'), PROCESS_TIMEOUT_MS)

    child.stdout.on('data', (chunk: Buffer) => {
      stdout = appendWithinLimit(stdout, chunk)
    })
    child.stderr.on('data', (chunk: Buffer) => {
      stderr = appendWithinLimit(stderr, chunk)
    })
    child.on('error', (error) => {
      clearTimeout(timeout)
      reject(error)
    })
    child.on('close', (exitCode) => {
      clearTimeout(timeout)
      resolve({ exitCode: exitCode ?? 1, stdout, stderr })
    })
  })
