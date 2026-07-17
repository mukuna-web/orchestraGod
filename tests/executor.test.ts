import { describe, expect, it, vi } from 'vitest'
import { executeCapability } from '../src/router/executor.js'
import { TEST_MANIFEST } from './fixtures/manifest.js'

describe('capability executor', () => {
  it('does not invoke an adapter when the permission gate is not allowed', async () => {
    const runner = vi.fn()
    const result = await executeCapability(
      TEST_MANIFEST.capabilities[1],
      { status: 'approval-required', missing: ['filesystem-write'], granted: [] },
      { cwd: '/tmp', task: 'implement code', runner }
    )

    expect(result.status).toBe('blocked')
    expect(runner).not.toHaveBeenCalled()
  })

  it('spawns command adapters as a program and argument array', async () => {
    const runner = vi.fn().mockResolvedValue({ exitCode: 0, stdout: 'clean', stderr: '' })
    const capability = TEST_MANIFEST.capabilities[5]
    const result = await executeCapability(
      capability,
      { status: 'allowed', missing: [], granted: ['filesystem-read', 'subprocess'] },
      { cwd: '/tmp/project', task: 'inspect git status', runner }
    )

    expect(runner).toHaveBeenCalledWith('git', ['status', '--short'], '/tmp/project')
    expect(result.status).toBe('succeeded')
  })
})
