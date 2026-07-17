import { readFile } from 'node:fs/promises'
import { validateSourceLock } from './sync.js'
import type { SourceLock } from './types.js'

export async function loadSourceLock(path: string): Promise<SourceLock> {
  const raw = await readFile(path, 'utf8')
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new TypeError('source lock is not valid JSON')
  }
  return validateSourceLock(parsed)
}
