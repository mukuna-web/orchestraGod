import type { HostId, Risk, TaskKind } from '../manifest/types.js'

export interface EvalTask {
  readonly id: string
  readonly description: string
  readonly host: HostId
  readonly expectedKind: TaskKind
  readonly expectedCapabilities: readonly string[]
  readonly expectedRisks: readonly Risk[]
}

export interface EvalResult {
  readonly strategy: 'ecc' | 'gstack' | 'orchestra'
  readonly evidenceStatus: 'sufficient' | 'insufficient'
  readonly evidenceMessage: string
  readonly taskCount: number
  readonly routedCount: number
  readonly coverage: number
  readonly classificationAccuracy: number
  readonly riskRecall: number | null
  readonly averageCostUsd: number
}
