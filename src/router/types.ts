import type {
  Capability,
  HostId,
  PermissionPolicy,
  ProviderStrategy,
  Risk,
  TaskKind
} from '../manifest/types.js'

export interface TaskClassification {
  readonly primary: TaskKind
  readonly secondary: readonly TaskKind[]
  readonly risks: readonly Risk[]
  readonly confidence: number
  readonly matchedTerms: readonly string[]
}

export interface SelectionRequest {
  readonly description: string
  readonly host: HostId
  readonly strategy: ProviderStrategy
}

export interface ScoredCapability {
  readonly capability: Capability
  readonly score: number
  readonly reasons: readonly string[]
}

export interface CapabilitySelection {
  readonly selected: Capability | undefined
  readonly score: number
  readonly reasons: readonly string[]
  readonly alternatives: readonly ScoredCapability[]
}

export type ExecutionMode = 'plan' | 'execute'
export type PermissionStatus = 'allowed' | 'approval-required' | 'denied'

export interface PermissionRequest {
  readonly mode: ExecutionMode
  readonly approvals: readonly Risk[]
}

export interface PermissionDecision {
  readonly status: PermissionStatus
  readonly missing: readonly Risk[]
  readonly granted: readonly Risk[]
  readonly denied?: readonly Risk[]
}

export interface RouteRequest extends SelectionRequest, PermissionRequest {
  readonly id?: string
  readonly cwd?: string
}

export interface RouteDecision {
  readonly request: RouteRequest
  readonly classification: TaskClassification
  readonly selection: CapabilitySelection
  readonly permission: PermissionDecision
}

export type PermissionEvaluator = (
  risks: readonly Risk[],
  request: PermissionRequest,
  policy: PermissionPolicy
) => PermissionDecision
