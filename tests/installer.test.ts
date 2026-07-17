import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { runProcess } from '../src/shared/process.js'

describe('installer safety', () => {
  it('documents explicit package and prefix inputs', async () => {
    const result = await runProcess('sh', ['scripts/install.sh', '--help'], process.cwd())

    expect(result.exitCode).toBe(0)
    expect(result.stdout).toContain('Usage:')
  })

  it('rejects remote package URLs', async () => {
    const prefix = await mkdtemp(join(tmpdir(), 'orchestra-prefix-'))
    try {
      const result = await runProcess(
        'sh',
        ['scripts/install.sh', '--prefix', prefix, 'https://example.com/package.tgz'],
        process.cwd()
      )

      expect(result.exitCode).toBe(2)
      expect(result.stderr).toContain('remote package URLs are not accepted')
    } finally {
      await rm(prefix, { recursive: true, force: true })
    }
  })

  it('rejects registry versions with trailing characters before invoking npm', async () => {
    const prefix = await mkdtemp(join(tmpdir(), 'orchestra-prefix-'))
    try {
      const result = await runProcess(
        'env',
        [
          'PATH=/usr/bin:/bin',
          'sh',
          'scripts/install.sh',
          '--prefix',
          prefix,
          'orchestra-router@1.2.3unexpected'
        ],
        process.cwd()
      )

      expect(result.exitCode).toBe(2)
      expect(result.stderr).toContain('exact orchestra-router@x.y.z version')
    } finally {
      await rm(prefix, { recursive: true, force: true })
    }
  })
})
