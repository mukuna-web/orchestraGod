import { describe, expect, it } from 'vitest'
import { evaluatePermission } from '../src/router/permission.js'
import { TEST_MANIFEST } from './fixtures/manifest.js'

describe('permission gate', () => {
  it('allows read-only planning without approvals', () => {
    const result = evaluatePermission(
      ['filesystem-read'],
      { mode: 'plan', approvals: [] },
      TEST_MANIFEST.policy
    )

    expect(result.status).toBe('allowed')
  })

  it('requires every execution risk to be approved', () => {
    const result = evaluatePermission(
      ['filesystem-write', 'subprocess'],
      { mode: 'execute', approvals: ['filesystem-write'] },
      TEST_MANIFEST.policy
    )

    expect(result.status).toBe('approval-required')
    expect(result.missing).toEqual(['subprocess'])
  })

  it('fails closed for denied credential access', () => {
    const result = evaluatePermission(
      ['credential-access'],
      { mode: 'execute', approvals: ['credential-access'] },
      TEST_MANIFEST.policy
    )

    expect(result.status).toBe('denied')
  })
})
