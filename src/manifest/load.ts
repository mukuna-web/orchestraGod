import { readFile } from 'node:fs/promises'
import { validateManifest } from './validate.js'
import type { CapabilityManifest } from './types.js'

export async function loadManifest(path: string): Promise<CapabilityManifest> {
  const raw = await readFile(path, 'utf8')
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new TypeError('manifest is not valid JSON')
  }
  return validateManifest(parsed)
}
