import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import type { ProcessRunner, ProcessResult } from '../shared/process.js'
import type { SourceLock, SourceLockEntry } from './types.js'

const FULL_SHA_PATTERN = /^[a-f0-9]{40}$/
const GITHUB_URL_PATTERN = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\.git$/

function requireRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError(label + ' must be an object')
  }
  return value as Record<string, unknown>
}

function validateEntry(value: unknown, index: number): string {
  const label = 'sources[' + String(index) + ']'
  const entry = requireRecord(value, label)
  if (entry['id'] !== 'ecc' && entry['id'] !== 'gstack') {
    throw new TypeError(label + '.id must be ecc or gstack')
  }
  if (typeof entry['url'] !== 'string' || !GITHUB_URL_PATTERN.test(entry['url'])) {
    throw new TypeError(label + '.url must be a credential-free HTTPS GitHub URL')
  }
  if (typeof entry['commit'] !== 'string' || !FULL_SHA_PATTERN.test(entry['commit'])) {
    throw new TypeError(label + '.commit must be a 40-character lowercase Git SHA')
  }
  if (entry['license'] !== 'MIT') {
    throw new TypeError(label + '.license must be MIT')
  }
  return entry['id']
}

export function validateSourceLock(input: unknown): SourceLock {
  const lock = requireRecord(input, 'source lock')
  if (lock['schemaVersion'] !== '1.0' || !Array.isArray(lock['sources'])) {
    throw new TypeError('source lock must use schemaVersion 1.0 and contain sources')
  }
  const ids = lock['sources'].map(validateEntry)
  if (new Set(ids).size !== ids.length) {
    throw new TypeError('source identifiers must be unique')
  }
  return input as SourceLock
}

async function requireSuccess(
  result: ProcessResult,
  operation: string
): Promise<ProcessResult> {
  if (result.exitCode !== 0) {
    throw new Error(operation + ' failed: ' + result.stderr.trim())
  }
  return result
}

export async function syncSource(
  entry: SourceLockEntry | undefined,
  target: string,
  runner: ProcessRunner
): Promise<void> {
  if (entry === undefined) {
    throw new TypeError('source entry is required')
  }
  await mkdir(dirname(target), { recursive: true })
  const gitDirectory = join(target, '.git')
  if (!existsSync(gitDirectory)) {
    await requireSuccess(
      await runner(
        'git',
        ['clone', '--filter=blob:none', '--no-checkout', entry.url, target],
        undefined
      ),
      'source clone'
    )
  }
  await requireSuccess(
    await runner('git', ['-C', target, 'fetch', '--depth=1', 'origin', entry.commit], undefined),
    'source fetch'
  )
  await requireSuccess(
    await runner('git', ['-C', target, 'checkout', '--detach', entry.commit], undefined),
    'source checkout'
  )
  const verification = await requireSuccess(
    await runner('git', ['-C', target, 'rev-parse', 'HEAD'], undefined),
    'source verification'
  )
  if (verification.stdout.trim() !== entry.commit) {
    throw new Error('source verification failed: HEAD does not match locked commit')
  }
}

function resolveTarget(root: string, id: string): string {
  const absoluteRoot = resolve(root)
  const target = resolve(absoluteRoot, id)
  if (!target.startsWith(absoluteRoot + sep)) {
    throw new Error('source target escapes source root')
  }
  return target
}

export async function syncLockedSources(
  lock: SourceLock,
  sourceRoot: string,
  runner: ProcessRunner
): Promise<void> {
  for (const entry of lock.sources) {
    await syncSource(entry, resolveTarget(sourceRoot, entry.id), runner)
  }
}
