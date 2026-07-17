import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { comparisonToCsv, comparisonToHtml, runComparison } from '../src/eval/comparison.js'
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

  it('exports allowlisted CSV and a printable interactive HTML dashboard', () => {
    const results = runComparison(TEST_MANIFEST, TASKS)
    const csv = comparisonToCsv(results)
    const html = comparisonToHtml(results)

    expect(csv.split('\n')[0]).toBe(
      'strategy,evidence_status,evidence_message,task_count,routed_count,coverage,classification_accuracy,risk_recall,average_cost_usd'
    )
    expect(csv).toContain('orchestra,sufficient,')
    expect(html).toContain('<details open>')
    expect(html).toContain('@media print')
    expect(html).toContain('Orchestra evaluation')
  })

  it('marks an empty task set as insufficient evidence in every export', () => {
    const results = runComparison(TEST_MANIFEST, [])
    const csv = comparisonToCsv(results)
    const html = comparisonToHtml(results)

    expect(
      results.every(
        (result) =>
          result.evidenceStatus === 'insufficient' &&
          result.taskCount === 0 &&
          result.coverage === 0 &&
          result.riskRecall === null
      )
    ).toBe(true)
    expect(csv).toContain('ecc,insufficient,')
    expect(csv).toContain(',not_available,')
    expect(html).toContain('Insufficient evidence')
    expect(html).toContain('not available')
  })

  it('does not report vacuous risk recall when tasks declare no expected risks', () => {
    const task = TASKS[0]
    expect(task).toBeDefined()
    const results = runComparison(TEST_MANIFEST, [{ ...task!, expectedRisks: [] }])

    expect(results.every((result) => result.evidenceStatus === 'sufficient')).toBe(true)
    expect(results.every((result) => result.riskRecall === null)).toBe(true)
  })
})
