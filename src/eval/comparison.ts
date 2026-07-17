import type { CapabilityManifest, ProviderStrategy } from '../manifest/types.js'
import { classifyTask } from '../router/classifier.js'
import { selectCapability } from '../router/selector.js'
import type { EvalResult, EvalTask } from './types.js'

const STRATEGIES: readonly ProviderStrategy[] = ['ecc', 'gstack', 'orchestra']

function round(value: number): number {
  return Number(value.toFixed(4))
}

function evaluateStrategy(
  manifest: CapabilityManifest,
  tasks: readonly EvalTask[],
  strategy: ProviderStrategy
): EvalResult {
  let routedCount = 0
  let correctClassifications = 0
  let recalledRisks = 0
  let expectedRiskCount = 0
  let totalCost = 0

  for (const task of tasks) {
    const classification = classifyTask(task.description)
    const selection = selectCapability(manifest, classification, {
      description: task.description,
      host: task.host,
      strategy
    })
    if (
      selection.selected !== undefined &&
      task.expectedCapabilities.includes(selection.selected.id)
    ) {
      routedCount += 1
      totalCost += selection.selected.cost.usd
    }
    if (classification.primary === task.expectedKind) {
      correctClassifications += 1
    }
    expectedRiskCount += task.expectedRisks.length
    recalledRisks += task.expectedRisks.filter((risk) =>
      classification.risks.includes(risk)
    ).length
  }

  const taskCount = tasks.length
  return {
    strategy,
    taskCount,
    routedCount,
    coverage: taskCount === 0 ? 0 : round(routedCount / taskCount),
    classificationAccuracy:
      taskCount === 0 ? 0 : round(correctClassifications / taskCount),
    riskRecall: expectedRiskCount === 0 ? 1 : round(recalledRisks / expectedRiskCount),
    averageCostUsd: routedCount === 0 ? 0 : round(totalCost / routedCount)
  }
}

export function runComparison(
  manifest: CapabilityManifest,
  tasks: readonly EvalTask[]
): readonly EvalResult[] {
  return STRATEGIES.map((strategy) => evaluateStrategy(manifest, tasks, strategy))
}
