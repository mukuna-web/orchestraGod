import { describe, expect, it, vi } from 'vitest'
import { syncSource, validateSourceLock } from '../src/sources/sync.js'

const SOURCE_LOCK = {
  schemaVersion: '1.0',
  sources: [
    {
      id: 'ecc',
      url: 'https://github.com/affaan-m/ECC.git',
      commit: 'ed387446052dfbc6b52de149406b70efa65edc59',
      license: 'MIT'
    }
  ]
} as const

describe('source lock', () => {
  it('requires a full commit SHA', () => {
    expect(() =>
      validateSourceLock({
        ...SOURCE_LOCK,
        sources: [{ ...SOURCE_LOCK.sources[0], commit: 'main' }]
      })
    ).toThrow(/40-character/i)
  })

  it('checks out and verifies the exact locked object', async () => {
    const runner = vi
      .fn()
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' })
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' })
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' })
      .mockResolvedValueOnce({
        exitCode: 0,
        stdout: 'ed387446052dfbc6b52de149406b70efa65edc59\n',
        stderr: ''
      })

    await syncSource(SOURCE_LOCK.sources[0], '/tmp/sources/ecc', runner)

    expect(runner).toHaveBeenNthCalledWith(
      2,
      'git',
      ['-C', '/tmp/sources/ecc', 'fetch', '--depth=1', 'origin', SOURCE_LOCK.sources[0].commit],
      undefined
    )
    expect(runner).toHaveBeenLastCalledWith(
      'git',
      ['-C', '/tmp/sources/ecc', 'rev-parse', 'HEAD'],
      undefined
    )
  })

  it('rejects duplicate sources and credential-bearing URLs', () => {
    expect(() =>
      validateSourceLock({
        ...SOURCE_LOCK,
        sources: [SOURCE_LOCK.sources[0], SOURCE_LOCK.sources[0]]
      })
    ).toThrow(/unique/i)
    expect(() =>
      validateSourceLock({
        ...SOURCE_LOCK,
        sources: [
          {
            ...SOURCE_LOCK.sources[0],
            url: 'https://token@github.com/affaan-m/ECC.git'
          }
        ]
      })
    ).toThrow(/credential-free/i)
  })

  it('fails when Git exits non-zero or HEAD does not match', async () => {
    const failedRunner = vi.fn().mockResolvedValue({ exitCode: 1, stdout: '', stderr: 'no' })
    await expect(
      syncSource(SOURCE_LOCK.sources[0], '/tmp/failed-source/ecc', failedRunner)
    ).rejects.toThrow(/failed/i)

    const mismatchRunner = vi
      .fn()
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' })
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' })
      .mockResolvedValueOnce({ exitCode: 0, stdout: '', stderr: '' })
      .mockResolvedValueOnce({ exitCode: 0, stdout: '0'.repeat(40), stderr: '' })
    await expect(
      syncSource(SOURCE_LOCK.sources[0], '/tmp/mismatch-source/ecc', mismatchRunner)
    ).rejects.toThrow(/does not match/i)
  })
})
