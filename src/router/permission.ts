import type { PermissionPolicy, Risk } from '../manifest/types.js'
import type { PermissionDecision, PermissionRequest } from './types.js'

function intersect(values: readonly Risk[], allowed: ReadonlySet<Risk>): readonly Risk[] {
  return values.filter((value) => allowed.has(value))
}

export function evaluatePermission(
  risks: readonly Risk[],
  request: PermissionRequest,
  policy: PermissionPolicy
): PermissionDecision {
  const uniqueRisks = [...new Set(risks)]
  const denied = intersect(uniqueRisks, new Set(policy.deny))
  if (denied.length > 0) {
    return { status: 'denied', missing: [], granted: [], denied }
  }

  const automatic = new Set(policy.autoAllow)
  const approved = new Set(request.approvals)
  const granted = uniqueRisks.filter((risk) => automatic.has(risk) || approved.has(risk))
  if (request.mode === 'plan') {
    return { status: 'allowed', missing: [], granted }
  }

  const approvalRisks = new Set(policy.requireApproval)
  const missing = uniqueRisks.filter((risk) => approvalRisks.has(risk) && !approved.has(risk))
  if (missing.length > 0) {
    return { status: 'approval-required', missing, granted }
  }
  return { status: 'allowed', missing: [], granted }
}
