import { randomUUID } from 'node:crypto'
import type { CapabilityManifest, Risk } from '../manifest/types.js'
import { runProcess, type ProcessRunner } from '../shared/process.js'
import {
  appendTraceEvent,
  persistTraceEvent,
  type TraceEvent,
  type TraceStage
} from '../trace/trace.js'
import { classifyTask } from './classifier.js'
import { executeCapability, type ExecutionResult } from './executor.js'
import { evaluatePermission } from './permission.js'
import { selectCapability } from './selector.js'
import type { RouteDecision, RouteRequest } from './types.js'

export interface PipelineOptions {
  readonly now?: () => string
  readonly runner?: ProcessRunner
  readonly tracePath?: string
}

export interface PipelineResult {
  readonly runId: string
  readonly decision: RouteDecision
  readonly execution: ExecutionResult
  readonly passed: boolean
  readonly trace: readonly TraceEvent[]
}

function combinedRisks(decision: Omit<RouteDecision, 'permission'>): readonly Risk[] {
  return [
    ...new Set([
      ...decision.classification.risks,
      ...(decision.selection.selected?.risks ?? [])
    ])
  ]
}

export function routeTask(
  manifest: CapabilityManifest,
  request: RouteRequest
): RouteDecision {
  const classification = classifyTask(request.description)
  const selection = selectCapability(manifest, classification, request)
  const partial = { request, classification, selection }
  const permission = evaluatePermission(combinedRisks(partial), request, manifest.policy)
  return { ...partial, permission }
}

async function addTrace(
  events: readonly TraceEvent[],
  runId: string,
  timestamp: string,
  stage: TraceStage,
  payload: Readonly<Record<string, unknown>>,
  tracePath: string | undefined
): Promise<readonly TraceEvent[]> {
  const event = appendTraceEvent(events.at(-1), { runId, timestamp, stage, payload })
  if (tracePath !== undefined) {
    await persistTraceEvent(tracePath, event)
  }
  return [...events, event]
}

export async function runPipeline(
  manifest: CapabilityManifest,
  request: RouteRequest,
  options: PipelineOptions = {}
): Promise<PipelineResult> {
  const runId = request.id ?? randomUUID()
  const now = options.now ?? (() => new Date().toISOString())
  const decision = routeTask(manifest, request)
  let trace: readonly TraceEvent[] = []

  trace = await addTrace(
    trace,
    runId,
    now(),
    'classification',
    { description: request.description, classification: decision.classification },
    options.tracePath
  )
  trace = await addTrace(
    trace,
    runId,
    now(),
    'selection',
    {
      capability: decision.selection.selected?.id ?? null,
      score: decision.selection.score,
      reasons: decision.selection.reasons
    },
    options.tracePath
  )
  trace = await addTrace(
    trace,
    runId,
    now(),
    'permission',
    { permission: decision.permission },
    options.tracePath
  )

  const execution =
    request.mode === 'execute'
      ? await executeCapability(decision.selection.selected, decision.permission, {
          cwd: request.cwd ?? process.cwd(),
          task: request.description,
          runner: options.runner ?? runProcess
        })
      : { status: 'blocked' as const, output: 'plan mode does not execute adapters' }
  trace = await addTrace(
    trace,
    runId,
    now(),
    'execution',
    { execution },
    options.tracePath
  )

  const passed =
    decision.selection.selected !== undefined &&
    decision.permission.status === 'allowed' &&
    (request.mode === 'plan' || execution.status === 'succeeded')
  trace = await addTrace(
    trace,
    runId,
    now(),
    'evaluation',
    { passed },
    options.tracePath
  )

  return { runId, decision, execution, passed, trace }
}
