import { readFile } from 'node:fs/promises'
import { HOST_IDS, RISKS, TASK_KINDS, type HostId, type Risk, type TaskKind } from '../manifest/types.js'
import type { EvalTask } from './types.js'

function requireStringArray(value: unknown, label: string): readonly string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new TypeError(label + ' must be an array of strings')
  }
  return value
}

function parseTask(value: unknown, index: number): EvalTask {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError('eval task ' + String(index) + ' must be an object')
  }
  const task = value as Record<string, unknown>
  if (typeof task['id'] !== 'string' || typeof task['description'] !== 'string') {
    throw new TypeError('eval task ' + String(index) + ' requires id and description')
  }
  if (!HOST_IDS.includes(task['host'] as HostId)) {
    throw new TypeError('eval task ' + task['id'] + ' has an unsupported host')
  }
  if (!TASK_KINDS.includes(task['expectedKind'] as TaskKind)) {
    throw new TypeError('eval task ' + task['id'] + ' has an unsupported task kind')
  }
  const expectedCapabilities = requireStringArray(
    task['expectedCapabilities'],
    'expectedCapabilities'
  )
  const expectedRisks = requireStringArray(task['expectedRisks'], 'expectedRisks')
  if (expectedRisks.some((risk) => !RISKS.includes(risk as Risk))) {
    throw new TypeError('eval task ' + task['id'] + ' has an unsupported risk')
  }
  return {
    id: task['id'],
    description: task['description'],
    host: task['host'] as HostId,
    expectedKind: task['expectedKind'] as TaskKind,
    expectedCapabilities,
    expectedRisks: expectedRisks as readonly Risk[]
  }
}

export async function loadEvalTasks(path: string): Promise<readonly EvalTask[]> {
  const parsed: unknown = JSON.parse(await readFile(path, 'utf8'))
  if (!Array.isArray(parsed)) {
    throw new TypeError('eval task file must contain an array')
  }
  const tasks = parsed.map(parseTask)
  if (new Set(tasks.map((task) => task.id)).size !== tasks.length) {
    throw new TypeError('eval task identifiers must be unique')
  }
  return tasks
}
