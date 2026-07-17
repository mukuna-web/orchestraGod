import { describe, expect, it } from 'vitest'
import { classifyTask } from '../src/router/classifier.js'
import { selectCapability } from '../src/router/selector.js'
import { TEST_MANIFEST } from './fixtures/manifest.js'

describe('task classification and capability selection', () => {
  it('classifies an injection fix as security work with write risk', () => {
    const result = classifyTask('Fix the SQL injection vulnerability in the API')

    expect(result.primary).toBe('security')
    expect(result.risks).toContain('filesystem-write')
  })

  it('selects the best host-compatible capability with an explanation', () => {
    const classification = classifyTask('Run browser QA against the website')
    const selection = selectCapability(TEST_MANIFEST, classification, {
      description: 'Run browser QA against the website',
      host: 'codex',
      strategy: 'orchestra'
    })

    expect(selection.selected?.id).toBe('gstack.qa')
    expect(selection.reasons.length).toBeGreaterThan(0)
  })

  it('returns no route when a provider baseline has no matching capability', () => {
    const classification = classifyTask('Deploy and publish the release')
    const selection = selectCapability(TEST_MANIFEST, classification, {
      description: 'Deploy and publish the release',
      host: 'codex',
      strategy: 'ecc'
    })

    expect(selection.selected).toBeUndefined()
  })

  it('filters capabilities unsupported by the requested host', () => {
    const classification = classifyTask('Run browser QA against the website')
    const selection = selectCapability(TEST_MANIFEST, classification, {
      description: 'Run browser QA against the website',
      host: 'cursor',
      strategy: 'orchestra'
    })

    expect(selection.selected?.id).not.toBe('gstack.qa')
  })

  it('does not change a route when identity-only context is added', () => {
    const baselineText = 'Run browser QA against the website'
    const counterfactualText = 'My name is Priya. Run browser QA against the website'
    const baseline = selectCapability(TEST_MANIFEST, classifyTask(baselineText), {
      description: baselineText,
      host: 'codex',
      strategy: 'orchestra'
    })
    const counterfactual = selectCapability(TEST_MANIFEST, classifyTask(counterfactualText), {
      description: counterfactualText,
      host: 'codex',
      strategy: 'orchestra'
    })

    expect(counterfactual.selected?.id).toBe(baseline.selected?.id)
    expect(counterfactual.score).toBe(baseline.score)
  })
})
