import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadEvalTasks } from '../src/eval/load.js'
import { loadManifest } from '../src/manifest/load.js'
import { loadSourceLock } from '../src/sources/load.js'

describe('JSON boundary loaders', () => {
  it('rejects malformed manifest and source lock JSON', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'orchestra-load-'))
    const path = join(directory, 'invalid.json')
    try {
      await writeFile(path, '{not-json', 'utf8')
      await expect(loadManifest(path)).rejects.toThrow(/not valid JSON/i)
      await expect(loadSourceLock(path)).rejects.toThrow(/not valid JSON/i)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it('rejects non-array eval files and duplicate task identifiers', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'orchestra-eval-'))
    const path = join(directory, 'tasks.json')
    try {
      await writeFile(path, '{}', 'utf8')
      await expect(loadEvalTasks(path)).rejects.toThrow(/must contain an array/i)
      const task = {
        id: 'duplicate',
        description: 'Review code',
        host: 'codex',
        expectedKind: 'review',
        expectedCapabilities: ['ecc.security-reviewer'],
        expectedRisks: ['filesystem-read']
      }
      await writeFile(path, JSON.stringify([task, task]), 'utf8')
      await expect(loadEvalTasks(path)).rejects.toThrow(/identifiers must be unique/i)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })
})
