export const HOST_IDS = ['codex', 'claude-code', 'opencode', 'cursor'] as const
export type HostId = (typeof HOST_IDS)[number]

export const PROVIDERS = ['ecc', 'gstack', 'orchestra'] as const
export type Provider = (typeof PROVIDERS)[number]
export type ProviderStrategy = Provider

export const CAPABILITY_KINDS = ['agent', 'skill', 'tool'] as const
export type CapabilityKind = (typeof CAPABILITY_KINDS)[number]

export const TASK_KINDS = [
  'planning',
  'implementation',
  'debugging',
  'review',
  'security',
  'testing',
  'browser-qa',
  'release',
  'research',
  'documentation'
] as const
export type TaskKind = (typeof TASK_KINDS)[number]

export const RISKS = [
  'filesystem-read',
  'filesystem-write',
  'network-read',
  'network-write',
  'subprocess',
  'credential-access',
  'destructive',
  'deployment'
] as const
export type Risk = (typeof RISKS)[number]

export interface CapabilityCost {
  readonly tokens: number
  readonly latencyMs: number
  readonly usd: number
}

export interface PromptAdapter {
  readonly type: 'prompt'
  readonly entrypoint: string
}

export interface CommandAdapter {
  readonly type: 'command'
  readonly program: string
  readonly args: readonly string[]
}

export type CapabilityAdapter = PromptAdapter | CommandAdapter

export interface Capability {
  readonly id: string
  readonly provider: Provider
  readonly kind: CapabilityKind
  readonly summary: string
  readonly taskKinds: readonly TaskKind[]
  readonly keywords: readonly string[]
  readonly tools: readonly string[]
  readonly risks: readonly Risk[]
  readonly cost: CapabilityCost
  readonly hosts: readonly HostId[]
  readonly adapter: CapabilityAdapter
}

export interface HostDefinition {
  readonly id: HostId
  readonly displayName: string
  readonly configPath: string
}

export interface PermissionPolicy {
  readonly autoAllow: readonly Risk[]
  readonly requireApproval: readonly Risk[]
  readonly deny: readonly Risk[]
}

export interface CapabilityManifest {
  readonly schemaVersion: '1.0'
  readonly name: string
  readonly policy: PermissionPolicy
  readonly hosts: readonly HostDefinition[]
  readonly capabilities: readonly Capability[]
}
