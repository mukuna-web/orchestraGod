import type { CapabilityManifest } from '../../src/manifest/types.js'

export const TEST_MANIFEST: CapabilityManifest = {
  schemaVersion: '1.0',
  name: 'test-router',
  policy: {
    autoAllow: ['filesystem-read', 'network-read'],
    requireApproval: ['filesystem-write', 'network-write', 'subprocess', 'destructive', 'deployment'],
    deny: ['credential-access']
  },
  hosts: [
    { id: 'codex', displayName: 'Codex', configPath: '.codex/config.toml' },
    { id: 'claude-code', displayName: 'Claude Code', configPath: 'CLAUDE.md' },
    { id: 'opencode', displayName: 'OpenCode', configPath: 'opencode.json' },
    { id: 'cursor', displayName: 'Cursor', configPath: '.cursor/rules/orchestra-router.mdc' }
  ],
  capabilities: [
    {
      id: 'ecc.security-reviewer',
      provider: 'ecc',
      kind: 'agent',
      summary: 'Reviews code for security defects.',
      taskKinds: ['security', 'review'],
      keywords: ['security', 'injection', 'vulnerability'],
      tools: ['filesystem'],
      risks: ['filesystem-read'],
      cost: { tokens: 6000, latencyMs: 45000, usd: 0.08 },
      hosts: ['codex', 'claude-code', 'opencode', 'cursor'],
      adapter: { type: 'prompt', entrypoint: 'agents/security-reviewer.md' }
    },
    {
      id: 'ecc.tdd-guide',
      provider: 'ecc',
      kind: 'agent',
      summary: 'Implements and tests code with TDD.',
      taskKinds: ['implementation', 'testing', 'debugging'],
      keywords: ['implement', 'test', 'fix', 'refactor'],
      tools: ['filesystem', 'test-runner'],
      risks: ['filesystem-write', 'subprocess'],
      cost: { tokens: 9000, latencyMs: 90000, usd: 0.14 },
      hosts: ['codex', 'claude-code', 'opencode', 'cursor'],
      adapter: { type: 'prompt', entrypoint: 'agents/tdd-guide.md' }
    },
    {
      id: 'gstack.office-hours',
      provider: 'gstack',
      kind: 'skill',
      summary: 'Shapes product ideas and plans.',
      taskKinds: ['planning', 'research'],
      keywords: ['plan', 'product', 'strategy', 'idea'],
      tools: [],
      risks: ['filesystem-read'],
      cost: { tokens: 7000, latencyMs: 60000, usd: 0.1 },
      hosts: ['codex', 'claude-code', 'opencode', 'cursor'],
      adapter: { type: 'prompt', entrypoint: 'skills/office-hours/SKILL.md' }
    },
    {
      id: 'gstack.qa',
      provider: 'gstack',
      kind: 'skill',
      summary: 'Runs browser-driven quality assurance.',
      taskKinds: ['browser-qa', 'testing'],
      keywords: ['browser', 'qa', 'website', 'visual'],
      tools: ['browser'],
      risks: ['network-read', 'subprocess'],
      cost: { tokens: 8000, latencyMs: 120000, usd: 0.12 },
      hosts: ['codex', 'claude-code', 'opencode'],
      adapter: { type: 'prompt', entrypoint: 'skills/qa/SKILL.md' }
    },
    {
      id: 'gstack.ship',
      provider: 'gstack',
      kind: 'skill',
      summary: 'Prepares and ships releases.',
      taskKinds: ['release'],
      keywords: ['release', 'deploy', 'ship', 'publish'],
      tools: ['git', 'github'],
      risks: ['filesystem-write', 'network-write', 'subprocess', 'deployment'],
      cost: { tokens: 10000, latencyMs: 180000, usd: 0.18 },
      hosts: ['codex', 'claude-code', 'opencode'],
      adapter: { type: 'prompt', entrypoint: 'skills/ship/SKILL.md' }
    },
    {
      id: 'orchestra.git-status',
      provider: 'orchestra',
      kind: 'tool',
      summary: 'Reads the current Git worktree status.',
      taskKinds: ['review'],
      keywords: ['git', 'status', 'worktree'],
      tools: ['git'],
      risks: ['filesystem-read', 'subprocess'],
      cost: { tokens: 0, latencyMs: 1000, usd: 0 },
      hosts: ['codex', 'claude-code', 'opencode', 'cursor'],
      adapter: { type: 'command', program: 'git', args: ['status', '--short'] }
    }
  ]
}
