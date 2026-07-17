import type { Risk, TaskKind } from '../manifest/types.js'
import type { TaskClassification } from './types.js'

interface ClassificationRule {
  readonly kind: TaskKind
  readonly terms: readonly string[]
}

const CLASSIFICATION_RULES: readonly ClassificationRule[] = [
  {
    kind: 'security',
    terms: ['security', 'injection', 'vulnerab*', 'unsafe', 'threat', 'auth*', 'secret']
  },
  {
    kind: 'browser-qa',
    terms: ['browser', 'website', 'visual', 'chromium', 'responsive', 'live qa']
  },
  {
    kind: 'release',
    terms: ['release', 'deploy', 'ship', 'publish', 'changelog', 'canary']
  },
  {
    kind: 'debugging',
    terms: ['debug', 'diagnose', 'failing', 'failure', 'intermittent', 'build error']
  },
  {
    kind: 'testing',
    terms: ['test*', 'coverage', 'regression', 'quality assurance']
  },
  {
    kind: 'implementation',
    terms: ['implement', 'add', 'fix', 'refactor', 'build', 'create endpoint']
  },
  {
    kind: 'research',
    terms: ['research', 'explore', 'competitor', 'investigate market']
  },
  {
    kind: 'planning',
    terms: ['plan', 'strategy', 'idea', 'shape', 'roadmap']
  },
  {
    kind: 'review',
    terms: ['review', 'inspect', 'git status', 'worktree']
  },
  {
    kind: 'documentation',
    terms: ['document', 'readme', 'guide', 'tutorial']
  }
]

const RISK_TERMS: ReadonlyArray<readonly [Risk, readonly string[]]> = [
  [
    'filesystem-write',
    [
      'fix',
      'implement',
      'refactor',
      'add',
      'increase',
      'prepare',
      'create',
      'write',
      'debug',
      'diagnose',
      'release',
      'changelog',
      'ship',
      'deploy',
      'publish',
      'test*',
      'coverage'
    ]
  ],
  [
    'network-read',
    [
      'research',
      'website',
      'staging',
      'deployed',
      'competitor',
      'live qa',
      'browser',
      'visual',
      'chromium',
      'responsive'
    ]
  ],
  ['network-write', ['deploy', 'publish', 'ship']],
  [
    'subprocess',
    [
      'test*',
      'coverage',
      'build',
      'browser',
      'qa',
      'chromium',
      'responsive',
      'visual',
      'git status',
      'worktree',
      'ship'
    ]
  ],
  ['credential-access', ['credential', 'password', 'api key', 'access token']],
  ['destructive', ['delete', 'remove', 'drop', 'destroy', 'wipe']],
  ['deployment', ['deploy', 'publish', 'canary']]
]

function matchesTerm(text: string, term: string): boolean {
  if (term.endsWith('*')) {
    return text.includes(term.slice(0, -1))
  }
  const special = '\\^$.*+?()[]{}|'
  const escaped = [...term]
    .map((character) => (special.includes(character) ? '\\' + character : character))
    .join('')
  return new RegExp('(?:^|\\b)' + escaped + '(?:\\b|$)', 'i').test(text)
}

function findTerms(text: string, terms: readonly string[]): readonly string[] {
  return terms.filter((term) => matchesTerm(text, term))
}

function unique<T>(values: readonly T[]): readonly T[] {
  return [...new Set(values)]
}

export function classifyTask(description: string): TaskClassification {
  const normalized = description.trim().toLowerCase()
  if (normalized.length === 0) {
    throw new TypeError('task description must not be empty')
  }

  const matches = CLASSIFICATION_RULES.map((rule) => ({
    ...rule,
    matched: findTerms(normalized, rule.terms)
  })).filter((rule) => rule.matched.length > 0)
  const strongPlanningLead =
    /^(plan|write an engineering plan|create a product strategy|shape an idea)\b/.test(normalized)
  const strongResearchLead = /^(research|explore)\b/.test(normalized)
  const strongImplementationLead = /^implement\b/.test(normalized)
  const primary = strongPlanningLead
    ? 'planning'
    : strongResearchLead
      ? 'research'
      : strongImplementationLead
        ? 'implementation'
        : (matches[0]?.kind ?? 'review')
  const secondary = unique(
    matches.map((match) => match.kind).filter((kind) => kind !== primary)
  )
  const matchedTerms = unique(matches.flatMap((match) => match.matched))
  const inferredRisks = RISK_TERMS.filter(([, terms]) =>
    terms.some((term) => matchesTerm(normalized, term))
  ).map(([risk]) => risk)
  const risks = unique<Risk>(['filesystem-read', ...inferredRisks])
  const confidence = Math.min(1, 0.45 + matchedTerms.length * 0.1)

  return { primary, secondary, risks, confidence, matchedTerms }
}
