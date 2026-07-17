import { createHash } from 'node:crypto'
import { appendFile } from 'node:fs/promises'

const GENESIS_HASH = '0'.repeat(64)
const SECRET_PATTERN = /\b(token|password|secret|api[_-]?key)\s*[:=]\s*[^\s,;]+/gi
const BEARER_PATTERN = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi

export type TraceStage =
  | 'classification'
  | 'selection'
  | 'permission'
  | 'execution'
  | 'evaluation'

export interface TraceEventInput {
  readonly runId: string
  readonly timestamp: string
  readonly stage: TraceStage
  readonly payload: Readonly<Record<string, unknown>>
}

export interface TraceEvent extends TraceEventInput {
  readonly previousHash: string
  readonly hash: string
}

function redactString(value: string): string {
  return value
    .replace(SECRET_PATTERN, (_match, label: string) => label + '=[REDACTED]')
    .replace(BEARER_PATTERN, 'Bearer [REDACTED]')
}

function redact(value: unknown): unknown {
  if (typeof value === 'string') {
    return redactString(value)
  }
  if (Array.isArray(value)) {
    return value.map(redact)
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, redact(nested)])
    )
  }
  return value
}

function canonicalize(value: unknown): string {
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalize).join(',') + ']'
  }
  if (typeof value === 'object' && value !== null) {
    const entries = Object.entries(value).sort(([left], [right]) => left.localeCompare(right))
    return (
      '{' +
      entries
        .map(([key, nested]) => JSON.stringify(key) + ':' + canonicalize(nested))
        .join(',') +
      '}'
    )
  }
  return JSON.stringify(value)
}

function calculateHash(event: Omit<TraceEvent, 'hash'>): string {
  return createHash('sha256').update(canonicalize(event)).digest('hex')
}

export function appendTraceEvent(
  previous: TraceEvent | undefined,
  input: TraceEventInput
): TraceEvent {
  const event = {
    ...input,
    payload: redact(input.payload) as Readonly<Record<string, unknown>>,
    previousHash: previous?.hash ?? GENESIS_HASH
  }
  return { ...event, hash: calculateHash(event) }
}

export function verifyTraceChain(events: readonly TraceEvent[]): boolean {
  let expectedPrevious = GENESIS_HASH
  for (const event of events) {
    const { hash, ...unsigned } = event
    if (event.previousHash !== expectedPrevious || calculateHash(unsigned) !== hash) {
      return false
    }
    expectedPrevious = hash
  }
  return true
}

export async function persistTraceEvent(path: string, event: TraceEvent): Promise<void> {
  await appendFile(path, JSON.stringify(event) + '\n', { encoding: 'utf8', mode: 0o600 })
}
