import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { runComparison } from '../src/eval/comparison.js'
import type { EvalTask } from '../src/eval/types.js'
import { TEST_MANIFEST } from './fixtures/manifest.js'

const TASKS = JSON.parse(
  readFileSync(new URL('../eval/tasks.json', import.meta.url), 'utf8')
) as EvalTask[]

describe('reproducible comparison suite', () => {
  it('contains exactly forty uniquely identified tasks', () => {
    expect(TASKS).toHaveLength(40)
    expect(new Set(TASKS.map((task) => task.id)).size).toBe(40)
  })

  it('compares ECC, gstack, and Orchestra deterministically', () => {
    const first = runComparison(TEST_MANIFEST, TASKS)
    const second = runComparison(TEST_MANIFEST, TASKS)

    expect(first).toEqual(second)
    expect(first.map((result) => result.strategy)).toEqual(['ecc', 'gstack', 'orchestra'])
    const orchestra = first[2]
    expect(orchestra?.coverage).toBeGreaterThan(first[0]?.coverage ?? 1)
    expect(orchestra?.coverage).toBeGreaterThan(first[1]?.coverage ?? 1)
    expect(orchestra?.coverage).toBe(1)
    expect(orchestra?.classificationAccuracy).toBe(1)
    expect(orchestra?.riskRecall).toBe(1)
  })
})
