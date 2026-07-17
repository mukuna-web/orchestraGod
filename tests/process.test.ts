import { describe, expect, it } from 'vitest'
import { runProcess } from '../src/shared/process.js'

describe('safe process runner', () => {
  it('captures stdout without using a shell', async () => {
    const result = await runProcess(
      process.execPath,
      ['-e', "process.stdout.write('ok')"],
      process.cwd()
    )

    expect(result).toEqual({ exitCode: 0, stdout: 'ok', stderr: '' })
  })

  it('captures stderr and a non-zero exit code', async () => {
    const result = await runProcess(
      process.execPath,
      ['-e', "process.stderr.write('bad'); process.exit(3)"]
    )

    expect(result.exitCode).toBe(3)
    expect(result.stderr).toBe('bad')
  })
})
