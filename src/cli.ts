#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { generateAllHostConfigs, writeHostConfigs } from './config/generator.js'
import { comparisonToCsv, comparisonToHtml, runComparison } from './eval/comparison.js'
import { loadEvalTasks } from './eval/load.js'
import {
  HOST_IDS,
  PROVIDERS,
  RISKS,
  type HostId,
  type ProviderStrategy,
  type Risk
} from './manifest/types.js'
import { loadManifest } from './manifest/load.js'
import { runPipeline } from './router/pipeline.js'
import { runProcess, type ProcessRunner } from './shared/process.js'
import { loadSourceLock } from './sources/load.js'
import { syncLockedSources } from './sources/sync.js'
import { verifyTraceChain, type TraceEvent } from './trace/trace.js'

export interface CliEnvironment {
  readonly cwd: string
  readonly stdout: (value: string) => void
  readonly stderr: (value: string) => void
  readonly runner?: ProcessRunner
}

interface ParsedArguments {
  readonly positionals: readonly string[]
  readonly options: ReadonlyMap<string, string | true>
}

const VALUE_OPTIONS = new Set([
  '--host',
  '--strategy',
  '--approve',
  '--manifest',
  '--trace',
  '--cwd',
  '--output',
  '--tasks',
  '--format',
  '--lock',
  '--root'
])
const BOOLEAN_OPTIONS = new Set(['--execute', '--json'])

function defaultEnvironment(): CliEnvironment {
  return {
    cwd: process.cwd(),
    stdout: (value) => process.stdout.write(value),
    stderr: (value) => process.stderr.write(value),
    runner: runProcess
  }
}

function parseArguments(args: readonly string[]): ParsedArguments {
  const positionals: string[] = []
  const options = new Map<string, string | true>()
  for (let index = 0; index < args.length; index += 1) {
    const current = args[index]
    if (current === undefined) {
      continue
    }
    if (BOOLEAN_OPTIONS.has(current)) {
      options.set(current, true)
      continue
    }
    if (VALUE_OPTIONS.has(current)) {
      const value = args[index + 1]
      if (value === undefined || value.startsWith('--')) {
        throw new TypeError(current + ' requires a value')
      }
      options.set(current, value)
      index += 1
      continue
    }
    if (current.startsWith('--')) {
      throw new TypeError('unknown option ' + current)
    }
    positionals.push(current)
  }
  return { positionals, options }
}

function option(parsed: ParsedArguments, key: string): string | undefined {
  const value = parsed.options.get(key)
  return typeof value === 'string' ? value : undefined
}

function filePath(cwd: string, value: string | undefined, fallback: string): string {
  return resolve(cwd, value ?? fallback)
}

function parseHost(value: string | undefined): HostId {
  const host = value ?? 'codex'
  if (!HOST_IDS.includes(host as HostId)) {
    throw new TypeError('unsupported host ' + host)
  }
  return host as HostId
}

function parseStrategy(value: string | undefined): ProviderStrategy {
  const strategy = value ?? 'orchestra'
  if (!PROVIDERS.includes(strategy as ProviderStrategy)) {
    throw new TypeError('unsupported strategy ' + strategy)
  }
  return strategy as ProviderStrategy
}

function parseApprovals(value: string | undefined): readonly Risk[] {
  if (value === undefined || value.trim().length === 0) {
    return []
  }
  const approvals = value.split(',').map((risk) => risk.trim())
  if (approvals.some((risk) => !RISKS.includes(risk as Risk))) {
    throw new TypeError('approval contains an unsupported risk')
  }
  return [...new Set(approvals)] as readonly Risk[]
}

async function routeCommand(
  parsed: ParsedArguments,
  environment: CliEnvironment
): Promise<number> {
  const description = parsed.positionals.join(' ').trim()
  if (description.length === 0) {
    throw new TypeError('route requires a task description')
  }
  const manifest = await loadManifest(
    filePath(environment.cwd, option(parsed, '--manifest'), 'orchestra.manifest.json')
  )
  const tracePath = option(parsed, '--trace')
  const result = await runPipeline(
    manifest,
    {
      description,
      host: parseHost(option(parsed, '--host')),
      strategy: parseStrategy(option(parsed, '--strategy')),
      mode: parsed.options.has('--execute') ? 'execute' : 'plan',
      approvals: parseApprovals(option(parsed, '--approve')),
      cwd: filePath(environment.cwd, option(parsed, '--cwd'), '.')
    },
    {
      runner: environment.runner ?? runProcess,
      ...(tracePath === undefined
        ? {}
        : { tracePath: filePath(environment.cwd, tracePath, tracePath) })
    }
  )
  environment.stdout(JSON.stringify(result, null, 2) + '\n')
  return result.passed ? 0 : 2
}

async function generateCommand(
  parsed: ParsedArguments,
  environment: CliEnvironment
): Promise<number> {
  const manifest = await loadManifest(
    filePath(environment.cwd, option(parsed, '--manifest'), 'orchestra.manifest.json')
  )
  const output = filePath(environment.cwd, option(parsed, '--output'), 'generated')
  const generated = generateAllHostConfigs(manifest)
  await writeHostConfigs(output, generated)
  environment.stdout(
    JSON.stringify({ output, files: Object.keys(generated).sort() }, null, 2) + '\n'
  )
  return 0
}

async function evalCommand(
  parsed: ParsedArguments,
  environment: CliEnvironment
): Promise<number> {
  const manifest = await loadManifest(
    filePath(environment.cwd, option(parsed, '--manifest'), 'orchestra.manifest.json')
  )
  const tasks = await loadEvalTasks(
    filePath(environment.cwd, option(parsed, '--tasks'), 'eval/tasks.json')
  )
  const results = runComparison(manifest, tasks)
  const format = option(parsed, '--format') ?? 'json'
  if (format === 'json') {
    environment.stdout(JSON.stringify(results, null, 2) + '\n')
  } else if (format === 'csv') {
    environment.stdout(comparisonToCsv(results))
  } else if (format === 'html') {
    environment.stdout(comparisonToHtml(results) + '\n')
  } else {
    throw new TypeError('unsupported evaluation format ' + format)
  }
  return 0
}

async function sourceCommand(
  parsed: ParsedArguments,
  environment: CliEnvironment
): Promise<number> {
  if (parsed.positionals[0] !== 'sync') {
    throw new TypeError('sources requires the sync subcommand')
  }
  const lock = await loadSourceLock(
    filePath(environment.cwd, option(parsed, '--lock'), 'sources.lock.json')
  )
  const root = filePath(environment.cwd, option(parsed, '--root'), '.orchestra/sources')
  await syncLockedSources(lock, root, environment.runner ?? runProcess)
  environment.stdout(JSON.stringify({ synced: lock.sources, root }, null, 2) + '\n')
  return 0
}

async function validateCommand(
  parsed: ParsedArguments,
  environment: CliEnvironment
): Promise<number> {
  const manifest = await loadManifest(
    filePath(environment.cwd, option(parsed, '--manifest'), 'orchestra.manifest.json')
  )
  environment.stdout(
    JSON.stringify(
      { valid: true, hosts: manifest.hosts.length, capabilities: manifest.capabilities.length },
      null,
      2
    ) + '\n'
  )
  return 0
}

async function traceCommand(
  parsed: ParsedArguments,
  environment: CliEnvironment
): Promise<number> {
  const path = parsed.positionals[0]
  if (path === undefined) {
    throw new TypeError('trace verify requires a JSONL path')
  }
  const events = (await readFile(filePath(environment.cwd, path, path), 'utf8'))
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as TraceEvent)
  const valid = verifyTraceChain(events)
  environment.stdout(JSON.stringify({ valid, events: events.length }, null, 2) + '\n')
  return valid ? 0 : 2
}

function help(environment: CliEnvironment): number {
  environment.stdout(
    [
      'orchestra route <task> [--host codex] [--strategy orchestra] [--execute]',
      'orchestra generate [--output generated]',
      'orchestra eval [--tasks eval/tasks.json] [--format json|csv|html]',
      'orchestra sources sync [--root .orchestra/sources]',
      'orchestra manifest validate',
      'orchestra trace verify <trace.jsonl>',
      ''
    ].join('\n')
  )
  return 0
}

export async function main(
  argv: readonly string[],
  environment: CliEnvironment = defaultEnvironment()
): Promise<number> {
  try {
    const command = argv[0]
    const parsed = parseArguments(argv.slice(1))
    if (command === 'route') return await routeCommand(parsed, environment)
    if (command === 'generate') return await generateCommand(parsed, environment)
    if (command === 'eval') return await evalCommand(parsed, environment)
    if (command === 'sources') return await sourceCommand(parsed, environment)
    if (command === 'manifest' && parsed.positionals[0] === 'validate') {
      return await validateCommand(
        { ...parsed, positionals: parsed.positionals.slice(1) },
        environment
      )
    }
    if (command === 'trace' && parsed.positionals[0] === 'verify') {
      return await traceCommand(
        { ...parsed, positionals: parsed.positionals.slice(1) },
        environment
      )
    }
    if (command === undefined || command === 'help' || command === '--help') {
      return help(environment)
    }
    throw new TypeError('unknown command ' + command)
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'unexpected error'
    environment.stderr('orchestra: ' + message + '\n')
    return 1
  }
}

const invokedPath = process.argv[1]
if (invokedPath !== undefined && resolve(invokedPath) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2))
}
