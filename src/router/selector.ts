import type { Capability, CapabilityManifest } from '../manifest/types.js'
import type {
  CapabilitySelection,
  ScoredCapability,
  SelectionRequest,
  TaskClassification
} from './types.js'

function keywordMatches(capability: Capability, description: string): readonly string[] {
  const normalized = description.toLowerCase()
  return capability.keywords.filter((keyword) => normalized.includes(keyword.toLowerCase()))
}

function scoreCapability(
  capability: Capability,
  classification: TaskClassification,
  description: string
): ScoredCapability {
  const matches = keywordMatches(capability, description)
  const primaryScore = capability.taskKinds.includes(classification.primary) ? 100 : 0
  const secondaryScore = classification.secondary.filter((kind) =>
    capability.taskKinds.includes(kind)
  ).length * 15
  const keywordScore = matches.length * 12
  const costPenalty = capability.cost.usd * 10 + capability.cost.latencyMs / 120_000
  const score = Number((primaryScore + secondaryScore + keywordScore - costPenalty).toFixed(3))
  const reasons = [
    'supports ' + classification.primary,
    ...(matches.length > 0 ? ['matched ' + matches.join(', ')] : []),
    'available on requested host'
  ]
  return { capability, score, reasons }
}

function compareScores(left: ScoredCapability, right: ScoredCapability): number {
  if (left.score !== right.score) {
    return right.score - left.score
  }
  return left.capability.id.localeCompare(right.capability.id)
}

export function selectCapability(
  manifest: CapabilityManifest,
  classification: TaskClassification,
  request: SelectionRequest
): CapabilitySelection {
  const candidates = manifest.capabilities
    .filter((capability) => request.strategy === 'orchestra' || capability.provider === request.strategy)
    .filter((capability) => capability.hosts.includes(request.host))
    .filter((capability) => capability.taskKinds.includes(classification.primary))
    .filter(
      (capability) =>
        capability.kind !== 'tool' || keywordMatches(capability, request.description).length > 0
    )
    .map((capability) => scoreCapability(capability, classification, request.description))
    .sort(compareScores)
  const winner = candidates[0]

  return {
    selected: winner?.capability,
    score: winner?.score ?? 0,
    reasons: winner?.reasons ?? ['no compatible capability'],
    alternatives: candidates.slice(1)
  }
}
