import type { CapabilityManifest, ProviderStrategy } from '../manifest/types.js'
import { classifyTask } from '../router/classifier.js'
import { selectCapability } from '../router/selector.js'
import type { EvalResult, EvalTask } from './types.js'

const STRATEGIES: readonly ProviderStrategy[] = ['ecc', 'gstack', 'orchestra']
const INSUFFICIENT_EVIDENCE_MESSAGE =
  'Insufficient evidence: the evaluation task set is empty; no routing claim is made.'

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
  const evidenceStatus = taskCount === 0 ? 'insufficient' : 'sufficient'
  return {
    strategy,
    evidenceStatus,
    evidenceMessage:
      evidenceStatus === 'insufficient'
        ? INSUFFICIENT_EVIDENCE_MESSAGE
        : `Evidence available from ${taskCount} evaluation tasks; candidate findings require human review.`,
    taskCount,
    routedCount,
    coverage: taskCount === 0 ? 0 : round(routedCount / taskCount),
    classificationAccuracy:
      taskCount === 0 ? 0 : round(correctClassifications / taskCount),
    riskRecall:
      expectedRiskCount === 0 ? null : round(recalledRisks / expectedRiskCount),
    averageCostUsd: routedCount === 0 ? 0 : round(totalCost / routedCount)
  }
}

export function runComparison(
  manifest: CapabilityManifest,
  tasks: readonly EvalTask[]
): readonly EvalResult[] {
  return STRATEGIES.map((strategy) => evaluateStrategy(manifest, tasks, strategy))
}

const CSV_FIELDS = [
  'strategy',
  'evidence_status',
  'evidence_message',
  'task_count',
  'routed_count',
  'coverage',
  'classification_accuracy',
  'risk_recall',
  'average_cost_usd'
] as const

function csvCell(value: string | number | null): string {
  if (value === null) {
    return 'not_available'
  }
  const text = String(value)
  return /[",\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
}

export function comparisonToCsv(results: readonly EvalResult[]): string {
  const rows = results.map((result) =>
    [
      result.strategy,
      result.evidenceStatus,
      result.evidenceMessage,
      result.taskCount,
      result.routedCount,
      result.coverage,
      result.classificationAccuracy,
      result.riskRecall,
      result.averageCostUsd
    ]
      .map(csvCell)
      .join(',')
  )
  return [CSV_FIELDS.join(','), ...rows].join('\n') + '\n'
}

export function comparisonToHtml(results: readonly EvalResult[]): string {
  const sufficient =
    results.length > 0 && results.every((result) => result.evidenceStatus === 'sufficient')
  const evidenceMessage =
    results[0]?.evidenceMessage ?? INSUFFICIENT_EVIDENCE_MESSAGE
  const cards = results
    .map(
      (result) =>
        `<article><strong>${result.strategy}</strong><span>${(result.coverage * 100).toFixed(1)}% coverage</span><small>${result.routedCount}/${result.taskCount} tasks routed · ${result.evidenceStatus} evidence</small></article>`
    )
    .join('')
  const rows = results
    .map(
      (result) =>
        `<tr><td>${result.strategy}</td><td>${result.evidenceStatus}</td><td>${result.taskCount}</td><td>${result.routedCount}</td><td>${result.coverage}</td><td>${result.classificationAccuracy}</td><td>${result.riskRecall ?? 'not available'}</td><td>${result.averageCostUsd}</td></tr>`
    )
    .join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Orchestra evaluation</title><style>
:root{color-scheme:dark;font-family:Inter,system-ui;background:#0a1020;color:#eef3ff}body{max-width:1100px;margin:auto;padding:48px 24px}h1{font-size:clamp(2.2rem,7vw,4.8rem)}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;margin:28px 0}article{display:flex;flex-direction:column;gap:8px;border:1px solid #2c3d66;border-radius:16px;padding:20px;background:#111a30}article strong{font-size:1.5rem;color:#8db4ff}small,.muted{color:#9ba9c4}summary{cursor:pointer;color:#8db4ff;margin:12px 0}.scroll{overflow:auto;border:1px solid #2c3d66;border-radius:14px}table{width:100%;border-collapse:collapse}th,td{padding:12px;border-bottom:1px solid #2c3d66;text-align:left}@media print{:root{color-scheme:light}body{padding:0}}
</style></head><body><p class="muted">Local deterministic routing benchmark</p><h1>Orchestra evaluation</h1><p>${sufficient ? evidenceMessage : INSUFFICIENT_EVIDENCE_MESSAGE}</p><section class="cards">${cards}</section><details open><summary>Strategy evidence</summary><div class="scroll"><table><thead><tr><th>Strategy</th><th>Evidence</th><th>Tasks</th><th>Routed</th><th>Coverage</th><th>Classification</th><th>Risk recall</th><th>Avg USD</th></tr></thead><tbody>${rows}</tbody></table></div></details></body></html>`
}
