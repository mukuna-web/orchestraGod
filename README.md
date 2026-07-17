# orchestra-router

A typed, permission-aware router for agent capabilities. It replaces the former
orchestraGod source dump with an original control plane and exact, external source pins
for [ECC](https://github.com/affaan-m/ECC) and
[gstack](https://github.com/garrytan/gstack).

## What it does

Every request follows the same executable pipeline:

task classification → capability selection → permission gate → execution → trace → evaluation

The source of truth is orchestra.manifest.json. It describes agents, skills, tools,
risks, estimated token/latency/USD cost, supported hosts, and dispatch adapters.
sources.lock.json pins ECC and gstack to full Git commit SHAs.

## Quick start

Requirements: Node.js 24 or newer and Git.

    npm ci --ignore-scripts
    npm run verify
    npm run build
    node dist/cli.js route "Run browser QA against the staging website" --host codex

To fetch the pinned upstreams into ignored local checkouts:

    node dist/cli.js sources sync

To generate native project configuration:

    npm run generate

Generated examples cover:

- Codex: .codex/config.toml plus per-agent TOML layers
- Claude Code: CLAUDE.md plus .claude/agents Markdown definitions
- OpenCode: opencode.json with subagents and per-tool permissions
- Cursor: .cursor/rules/orchestra-router.mdc

## Permission model

Planning is non-executing. Execute mode fails closed unless every required risk is
explicitly approved. Credential access is denied by the default policy.

    node dist/cli.js route "Inspect git worktree status" \
      --execute \
      --approve subprocess

Command adapters are fixed executable/argument arrays and are spawned without a shell.
The default manifest allowlists only a read-only git status tool; prompt adapters emit a
host dispatch for the generated host configuration to consume.

## Evaluation

The offline suite contains forty versioned tasks spanning planning, implementation,
debugging, review, security, testing, browser QA, research, and release work.

    npm run eval

Export the same allowlisted aggregate comparison as CSV or as an interactive, printable HTML
dashboard. Open the HTML in a browser and use Print to save PDF.

    node dist/cli.js eval --format csv > orchestra-evaluation.csv
    node dist/cli.js eval --format html > orchestra-evaluation.html

It compares three deterministic strategies against identical tasks:

- ECC alone
- gstack alone
- Orchestra, which can select across both plus native tools

These are routing and permission evaluations, not claims about model answer quality. Every JSON,
CSV, and HTML result includes an evidence status and message. An empty task set reports zero
coverage, `insufficient` evidence, and no routing claim. Risk recall is `null` in JSON and
`not_available` in CSV (`not available` in HTML) when no expected risk labels exist, rather than
reporting a vacuous perfect score. Evaluation results are candidates for human review; execution
still passes through the permission gate and cannot infer approval from a benchmark.

## Install and release artifacts

The installer only accepts a local package/archive or an exact
orchestra-router@x.y.z registry spec. It rejects remote URLs.

    sh scripts/install.sh --prefix "$HOME/.local" ./orchestra-router-0.1.0.tgz

Release CI produces the npm tarball, SHA-256 checksums, and CycloneDX SBOM. Run the
two-minute demo with:

    npm run demo

## Development

    npm run typecheck
    npm run lint
    npm run test:coverage
    npm run test:installer
    npm run security:scan
    npm run sbom

See docs/architecture.md, docs/threat-model.md, and
docs/testing/orchestra-router.tdd.md for design and evidence.

## Responsible operations

Routes are local, deterministic, and explainable through matched terms, candidate scores,
permission status, fixed adapters, and a redacted hash-chained trace. Identity-only context is
covered by counterfactual routing tests. CSV excludes task descriptions and trace payloads; HTML
uses only aggregate strategy metrics.

- [Privacy and local analysis](PRIVACY.md)
- [Reviewer training](docs/REVIEWER_TRAINING.md)
- [Deployment runbook](docs/DEPLOYMENT_RUNBOOK.md)
- [Counterfactual and fairness checks](docs/FAIRNESS_AND_COUNTERFACTUALS.md)
- [Outcome metrics](docs/METRICS.md)
