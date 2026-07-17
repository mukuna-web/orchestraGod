import {
  CAPABILITY_KINDS,
  HOST_IDS,
  PROVIDERS,
  RISKS,
  TASK_KINDS,
  type CapabilityManifest
} from './types.js'

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requireRecord(value: unknown, label: string): UnknownRecord {
  if (!isRecord(value)) {
    throw new TypeError(label + ' must be an object')
  }
  return value
}

function requireString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(label + ' must be a non-empty string')
  }
  return value
}

function requireNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new TypeError(label + ' must be a non-negative finite number')
  }
  return value
}

function requireArray(value: unknown, label: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new TypeError(label + ' must be an array')
  }
  return value
}

function requireEnum(
  value: unknown,
  allowed: readonly string[],
  label: string
): string {
  const parsed = requireString(value, label)
  if (!allowed.includes(parsed)) {
    throw new TypeError(label + ' has unsupported value ' + parsed)
  }
  return parsed
}

function validateStringArray(value: unknown, label: string): void {
  for (const [index, item] of requireArray(value, label).entries()) {
    requireString(item, label + '[' + String(index) + ']')
  }
}

function validateEnumArray(
  value: unknown,
  allowed: readonly string[],
  label: string
): void {
  for (const [index, item] of requireArray(value, label).entries()) {
    requireEnum(item, allowed, label + '[' + String(index) + ']')
  }
}

function validatePolicy(value: unknown): void {
  const policy = requireRecord(value, 'policy')
  validateEnumArray(policy['autoAllow'], RISKS, 'policy.autoAllow')
  validateEnumArray(policy['requireApproval'], RISKS, 'policy.requireApproval')
  validateEnumArray(policy['deny'], RISKS, 'policy.deny')
}

function validateHost(value: unknown, index: number): string {
  const label = 'hosts[' + String(index) + ']'
  const host = requireRecord(value, label)
  const id = requireEnum(host['id'], HOST_IDS, label + '.id')
  requireString(host['displayName'], label + '.displayName')
  requireString(host['configPath'], label + '.configPath')
  return id
}

function validateAdapter(value: unknown, label: string): void {
  const adapter = requireRecord(value, label)
  const type = requireEnum(adapter['type'], ['prompt', 'command'], label + '.type')
  if (type === 'prompt') {
    requireString(adapter['entrypoint'], label + '.entrypoint')
    return
  }
  requireString(adapter['program'], label + '.program')
  validateStringArray(adapter['args'], label + '.args')
}

function validateCapability(
  value: unknown,
  index: number,
  knownHosts: ReadonlySet<string>
): string {
  const label = 'capabilities[' + String(index) + ']'
  const capability = requireRecord(value, label)
  const id = requireString(capability['id'], label + '.id')
  requireEnum(capability['provider'], PROVIDERS, label + '.provider')
  requireEnum(capability['kind'], CAPABILITY_KINDS, label + '.kind')
  requireString(capability['summary'], label + '.summary')
  validateEnumArray(capability['taskKinds'], TASK_KINDS, label + '.taskKinds')
  validateStringArray(capability['keywords'], label + '.keywords')
  validateStringArray(capability['tools'], label + '.tools')
  validateEnumArray(capability['risks'], RISKS, label + '.risks')
  validateStringArray(capability['hosts'], label + '.hosts')

  for (const host of requireArray(capability['hosts'], label + '.hosts')) {
    if (!knownHosts.has(String(host))) {
      throw new TypeError(label + ' references unknown host ' + String(host))
    }
  }

  const cost = requireRecord(capability['cost'], label + '.cost')
  requireNumber(cost['tokens'], label + '.cost.tokens')
  requireNumber(cost['latencyMs'], label + '.cost.latencyMs')
  requireNumber(cost['usd'], label + '.cost.usd')
  validateAdapter(capability['adapter'], label + '.adapter')
  return id
}

function assertUnique(values: readonly string[], label: string): void {
  const seen = new Set<string>()
  for (const value of values) {
    if (seen.has(value)) {
      throw new TypeError('duplicate ' + label + ' identifier: ' + value)
    }
    seen.add(value)
  }
}

export function validateManifest(input: unknown): CapabilityManifest {
  const manifest = requireRecord(input, 'manifest')
  if (manifest['schemaVersion'] !== '1.0') {
    throw new TypeError('schemaVersion must be 1.0')
  }
  requireString(manifest['name'], 'name')
  validatePolicy(manifest['policy'])

  const hostIds = requireArray(manifest['hosts'], 'hosts').map(validateHost)
  assertUnique(hostIds, 'host')
  const knownHosts = new Set(hostIds)
  const capabilityIds = requireArray(manifest['capabilities'], 'capabilities').map(
    (value, index) => validateCapability(value, index, knownHosts)
  )
  assertUnique(capabilityIds, 'capability')
  return input as CapabilityManifest
}
