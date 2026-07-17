import { describe, expect, it } from 'vitest'
import { generateAllHostConfigs } from '../src/config/generator.js'
import { TEST_MANIFEST } from './fixtures/manifest.js'

describe('host config generation', () => {
  it('generates all supported host formats from one manifest', () => {
    const generated = generateAllHostConfigs(TEST_MANIFEST)

    expect(Object.keys(generated)).toEqual(expect.arrayContaining([
      '.codex/config.toml',
      '.codex/agents/ecc-security-reviewer.toml',
      '.claude/agents/ecc-security-reviewer.md',
      '.cursor/rules/orchestra-router.mdc',
      'CLAUDE.md',
      'opencode.json'
    ]))
    expect(generated['.codex/config.toml']).toContain('ecc.security-reviewer')
    expect(generated['.claude/agents/ecc-security-reviewer.md']).toContain('permissionMode: plan')
    expect(generated['CLAUDE.md']).toContain('gstack.office-hours')
    expect(JSON.parse(generated['opencode.json'] ?? '{}')).toHaveProperty('agent')
  })
})
