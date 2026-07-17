import { describe, expect, it } from 'vitest'
import { validateManifest } from '../src/manifest/validate.js'
import { TEST_MANIFEST } from './fixtures/manifest.js'

describe('capability manifest', () => {
  it('accepts a fully typed manifest', () => {
    expect(validateManifest(TEST_MANIFEST)).toEqual(TEST_MANIFEST)
  })

  it('rejects duplicate capability identifiers', () => {
    const invalid = {
      ...TEST_MANIFEST,
      capabilities: [...TEST_MANIFEST.capabilities, TEST_MANIFEST.capabilities[0]]
    }

    expect(() => validateManifest(invalid)).toThrow(/duplicate capability/i)
  })

  it('rejects unknown hosts referenced by a capability', () => {
    const first = TEST_MANIFEST.capabilities[0]
    const invalid = {
      ...TEST_MANIFEST,
      capabilities: [
        { ...first, hosts: ['unknown-host'] },
        ...TEST_MANIFEST.capabilities.slice(1)
      ]
    }

    expect(() => validateManifest(invalid)).toThrow(/unknown host/i)
  })

  it('rejects invalid schema, policy, costs, and adapters at the boundary', () => {
    expect(() => validateManifest(null)).toThrow(/must be an object/i)
    expect(() => validateManifest({ ...TEST_MANIFEST, schemaVersion: '2.0' })).toThrow(
      /schemaVersion/i
    )
    expect(() =>
      validateManifest({
        ...TEST_MANIFEST,
        policy: { ...TEST_MANIFEST.policy, autoAllow: 'filesystem-read' }
      })
    ).toThrow(/must be an array/i)

    const capability = TEST_MANIFEST.capabilities[0]
    expect(capability).toBeDefined()
    expect(() =>
      validateManifest({
        ...TEST_MANIFEST,
        capabilities: [
          { ...capability, cost: { tokens: -1, latencyMs: 0, usd: 0 } },
          ...TEST_MANIFEST.capabilities.slice(1)
        ]
      })
    ).toThrow(/non-negative/i)
    expect(() =>
      validateManifest({
        ...TEST_MANIFEST,
        capabilities: [
          { ...capability, adapter: { type: 'unknown' } },
          ...TEST_MANIFEST.capabilities.slice(1)
        ]
      })
    ).toThrow(/unsupported value/i)
  })
})
