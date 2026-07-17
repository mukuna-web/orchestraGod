import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { main, type CliEnvironment } from '../src/cli.js'
import { appendTraceEvent } from '../src/trace/trace.js'

function captureEnvironment(overrides: Partial<CliEnvironment> = {}): {
  readonly environment: CliEnvironment
  readonly stdout: string[]
  readonly stderr: string[]
} {
  const stdout: string[] = []
  const stderr: string[] = []
  return {
    environment: {
      cwd: process.cwd(),
      stdout: (value) => stdout.push(value),
      stderr: (value) => stderr.push(value),
      ...overrides
    },
    stdout,
    stderr
  }
}

describe('orchestra CLI', () => {
  it('routes a task through all pipeline stages in plan mode', async () => {
    const capture = captureEnvironment()
    const exitCode = await main(
      ['route', 'Run browser QA against the staging website', '--host', 'codex'],
      capture.environment
    )
    const result = JSON.parse(capture.stdout.join(''))

    expect(exitCode).toBe(0)
    expect(result.decision.selection.selected.id).toBe('gstack.qa')
    expect(result.trace).toHaveLength(5)
  })

  it('does not execute when a required approval is missing', async () => {
    const runner = vi.fn()
    const capture = captureEnvironment({ runner })
    const exitCode = await main(
      [
        'route',
        'Inspect git worktree status',
        '--host',
        'codex',
        '--execute',
        '--approve',
        'filesystem-read'
      ],
      capture.environment
    )
    const result = JSON.parse(capture.stdout.join(''))

    expect(exitCode).toBe(2)
    expect(result.decision.permission.status).toBe('approval-required')
    expect(runner).not.toHaveBeenCalled()
  })

  it('generates native configuration files for every host', async () => {
    const output = await mkdtemp(join(tmpdir(), 'orchestra-config-'))
    const capture = captureEnvironment()
    try {
      const exitCode = await main(['generate', '--output', output], capture.environment)

      expect(exitCode).toBe(0)
      await expect(access(join(output, '.codex/config.toml'))).resolves.toBeUndefined()
      await expect(access(join(output, '.claude/agents/ecc-security-reviewer.md'))).resolves.toBeUndefined()
      expect(JSON.parse(await readFile(join(output, 'opencode.json'), 'utf8'))).toHaveProperty(
        'agent'
      )
    } finally {
      await rm(output, { recursive: true, force: true })
    }
  })

  it('runs the forty-task three-strategy comparison', async () => {
    const capture = captureEnvironment()
    const exitCode = await main(['eval'], capture.environment)
    const report = JSON.parse(capture.stdout.join(''))

    expect(exitCode).toBe(0)
    expect(report).toHaveLength(3)
    expect(report[2].taskCount).toBe(40)
  })

  it('emits evaluation CSV and HTML formats', async () => {
    const csv = captureEnvironment()
    const html = captureEnvironment()

    expect(await main(['eval', '--format', 'csv'], csv.environment)).toBe(0)
    expect(csv.stdout.join('')).toContain('strategy,evidence_status,evidence_message,task_count')
    expect(await main(['eval', '--format', 'html'], html.environment)).toBe(0)
    expect(html.stdout.join('')).toContain('Orchestra evaluation')
  })

  it('emits explicit insufficient-evidence status for empty JSON, CSV, and HTML', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'orchestra-empty-eval-'))
    const tasksPath = join(directory, 'tasks.json')
    try {
      await writeFile(tasksPath, '[]\n', 'utf8')
      const json = captureEnvironment()
      const csv = captureEnvironment()
      const html = captureEnvironment()

      expect(await main(['eval', '--tasks', tasksPath], json.environment)).toBe(0)
      expect(JSON.parse(json.stdout.join(''))[0]).toMatchObject({
        evidenceStatus: 'insufficient',
        riskRecall: null
      })

      expect(
        await main(['eval', '--tasks', tasksPath, '--format', 'csv'], csv.environment)
      ).toBe(0)
      expect(csv.stdout.join('')).toContain('ecc,insufficient,')
      expect(csv.stdout.join('')).toContain(',not_available,')

      expect(
        await main(['eval', '--tasks', tasksPath, '--format', 'html'], html.environment)
      ).toBe(0)
      expect(html.stdout.join('')).toContain('Insufficient evidence')
      expect(html.stdout.join('')).toContain('not available')
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it('executes an approved fixed command adapter', async () => {
    const runner = vi.fn().mockResolvedValue({ exitCode: 0, stdout: 'clean', stderr: '' })
    const capture = captureEnvironment({ runner })
    const exitCode = await main(
      [
        'route',
        'Inspect git worktree status',
        '--host',
        'codex',
        '--execute',
        '--approve',
        'subprocess'
      ],
      capture.environment
    )

    expect(exitCode).toBe(0)
    expect(runner).toHaveBeenCalledWith('git', ['status', '--short'], process.cwd())
  })

  it('validates manifests and reports user input errors', async () => {
    const valid = captureEnvironment()
    const invalid = captureEnvironment()

    expect(await main(['manifest', 'validate'], valid.environment)).toBe(0)
    expect(JSON.parse(valid.stdout.join('')).capabilities).toBe(12)
    expect(await main(['route', 'task', '--host', 'unknown'], invalid.environment)).toBe(1)
    expect(invalid.stderr.join('')).toContain('unsupported host')
  })

  it('verifies a persisted trace chain', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'orchestra-trace-'))
    const tracePath = join(directory, 'trace.jsonl')
    const event = appendTraceEvent(undefined, {
      runId: 'cli-trace',
      timestamp: '2026-07-16T00:00:00.000Z',
      stage: 'classification',
      payload: { primary: 'review' }
    })
    const capture = captureEnvironment()
    try {
      await writeFile(tracePath, JSON.stringify(event) + '\n', 'utf8')
      expect(await main(['trace', 'verify', tracePath], capture.environment)).toBe(0)
      expect(JSON.parse(capture.stdout.join('')).valid).toBe(true)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })

  it('prints help and rejects unknown commands', async () => {
    const helpCapture = captureEnvironment()
    const errorCapture = captureEnvironment()

    expect(await main(['help'], helpCapture.environment)).toBe(0)
    expect(helpCapture.stdout.join('')).toContain('orchestra route')
    expect(await main(['unknown'], errorCapture.environment)).toBe(1)
    expect(errorCapture.stderr.join('')).toContain('unknown command')
  })
})
