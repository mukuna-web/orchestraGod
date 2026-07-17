import { describe, expect, it } from 'vitest'
import { appendTraceEvent, verifyTraceChain } from '../src/trace/trace.js'

describe('trace chain', () => {
  it('redacts secrets and creates a verifiable hash chain', () => {
    const first = appendTraceEvent(undefined, {
      runId: 'run-1',
      timestamp: '2026-07-16T00:00:00.000Z',
      stage: 'classification',
      payload: { task: 'token=secret-value' }
    })
    const second = appendTraceEvent(first, {
      runId: 'run-1',
      timestamp: '2026-07-16T00:00:01.000Z',
      stage: 'selection',
      payload: { capability: 'ecc.security-reviewer' }
    })

    expect(JSON.stringify(first)).not.toContain('secret-value')
    expect(verifyTraceChain([first, second])).toBe(true)
  })

  it('detects a modified trace payload', () => {
    const event = appendTraceEvent(undefined, {
      runId: 'run-2',
      timestamp: '2026-07-16T00:00:00.000Z',
      stage: 'classification',
      payload: { primary: 'review' }
    })

    expect(verifyTraceChain([{ ...event, stage: 'execution' }])).toBe(false)
  })
})
