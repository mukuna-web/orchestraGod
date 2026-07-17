import type { Capability } from '../manifest/types.js'
import type { ProcessRunner } from '../shared/process.js'
import type { PermissionDecision } from './types.js'

const ALLOWED_COMMANDS = new Set(['git'])

export interface ExecutionContext {
  readonly cwd: string
  readonly task: string
  readonly runner: ProcessRunner
}

export interface ExecutionResult {
  readonly status: 'succeeded' | 'failed' | 'blocked'
  readonly exitCode?: number
  readonly output: string
}

function blocked(reason: string): ExecutionResult {
  return { status: 'blocked', output: reason }
}

export async function executeCapability(
  capability: Capability | undefined,
  permission: PermissionDecision,
  context: ExecutionContext
): Promise<ExecutionResult> {
  if (capability === undefined) {
    return blocked('no capability selected')
  }
  if (permission.status !== 'allowed') {
    return blocked('permission status is ' + permission.status)
  }

  if (capability.adapter.type === 'prompt') {
    return {
      status: 'succeeded',
      exitCode: 0,
      output: JSON.stringify({
        type: 'host-dispatch',
        provider: capability.provider,
        entrypoint: capability.adapter.entrypoint,
        task: context.task
      })
    }
  }

  if (!ALLOWED_COMMANDS.has(capability.adapter.program)) {
    return blocked('command adapter program is not allowlisted')
  }

  try {
    const result = await context.runner(
      capability.adapter.program,
      capability.adapter.args,
      context.cwd
    )
    return {
      status: result.exitCode === 0 ? 'succeeded' : 'failed',
      exitCode: result.exitCode,
      output: result.exitCode === 0 ? result.stdout : result.stderr
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'unknown process error'
    return { status: 'failed', output: message }
  }
}
