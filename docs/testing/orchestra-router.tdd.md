# Orchestra Router TDD evidence

This rebuild used executable behavior tests as the specification. Tests were committed
before implementation, kept through GREEN, and expanded only for newly exposed boundary
conditions.

## User journeys covered

1. Validate a typed capability manifest and exact upstream source locks.
2. Classify a task and select an available capability for a requested host.
3. Fail closed at a permission boundary before any side effect.
4. Execute a fixed adapter without a shell and persist a verifiable, redacted trace.
5. Generate native Codex, Claude Code, OpenCode, and Cursor configuration from one manifest.
6. Compare ECC, gstack, and Orchestra on the same forty versioned tasks.
7. Install and invoke the packed artifact in an isolated prefix.

## RED checkpoints

| Commit | Expected failure |
| --- | --- |
| `f9d0fc9` | Core tests could not resolve the absent manifest, router, permission, source, trace, and eval modules. |
| `745883d` | Host configuration tests could not resolve the absent generator. |
| `7825627` | CLI integration tests could not resolve or invoke the absent CLI. |
| `6365f14` | Installer integration tests exited 127 because `scripts/install.sh` did not exist. |
| `7d06c5b` | The stricter eval assertion reported 95–97.5 percent classification accuracy before precedence fixes. |
| `5c19980` | A malformed exact-version spec reached npm and exited 127 instead of failing validation. |
| `0e48d40` | The risk-recall gate reported 81.97 percent before browser, worktree, coverage, and plural-test vocabulary was completed. |

## GREEN checkpoints

| Commit or state | Evidence |
| --- | --- |
| `160b4cd` | Typed manifest, router, permission gate, executor, trace, evaluator, and pinned-source tests pass. |
| `f446f35` | Route, generate, eval, source, manifest, and trace CLI flows pass. |
| `14ea8d2` and final classifier state | All forty Orchestra eval cases classify, recall expected risks, and route to an accepted capability. |
| Final delivery state | Exact-version validation, packaged installer, config drift check, security scan, SBOM, and demo pass. |

## Final local verification

Run on Node.js 24.14.0:

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm run test:coverage` | 12 files and 37 tests passed |
| `npm run build` | Passed |
| `npm run security:scan` | Passed |
| `npm run check:generated` | 28 generated files match the manifest |
| `npm run test:installer` | Packed install, help, and manifest validation passed |
| `npm audit --audit-level=high` | 0 vulnerabilities |
| `npm run sbom` | CycloneDX JSON produced |
| `npm run demo` | Two-minute deterministic demo passed |

Coverage from the final suite:

- Statements: 89.56 percent (455/508)
- Branches: 80.20 percent (235/293)
- Functions: 93.28 percent (125/134)
- Lines: 89.48 percent (434/485)

The eval measures deterministic routing, risk recall, and estimated routing cost. It does
not claim to measure model answer quality.

## Evaluation-evidence abstention follow-up (2026-07-16)

No external plan was used. The user journey was: as an evaluation operator, I want empty or
unlabelled suites to expose unavailable evidence consistently, so that JSON, CSV, and HTML cannot
turn missing evidence into an apparent perfect result.

| Guarantee | Test | Type | Result |
| --- | --- | --- | --- |
| Empty suites carry `insufficient` status and `null` risk recall in JSON | `tests/cli.test.ts` empty JSON case | integration | PASS |
| CSV carries the same status and renders unavailable risk recall as `not_available` | `tests/eval.test.ts` and `tests/cli.test.ts` empty CSV cases | unit + integration | PASS |
| HTML states insufficient evidence and renders unavailable risk recall as `not available` | `tests/eval.test.ts` and `tests/cli.test.ts` empty HTML cases | unit + integration | PASS |
| A non-empty suite with no expected risk labels does not receive vacuous 1.0 risk recall | `tests/eval.test.ts` no-risk-label case | unit | PASS |

RED evidence: the focused Vitest command ran 15 tests; 4 failed on the absent status fields,
old CSV schema, and vacuous `riskRecall: 1`, while 11 unrelated cases passed. GREEN evidence: the
same command passed all 15 tests after the minimal implementation.

Final verification used `npm run verify`: 12 files and 43 tests passed, with 89.88% statements,
82.01% branches, 93.61% functions, and 89.80% lines. `npm run test:installer` passed and
`npm audit --audit-level=moderate` reported zero vulnerabilities. No intermediate checkpoint
commits were created because the publication workflow required the changes to remain staged for a
single owner-authored commit; this section preserves the RED/GREEN evidence for that merge.

`sufficient` means only that the declared suite is non-empty. It is not a claim that the task set
is statistically representative. Risk recall remains unavailable whenever no expected risk labels
are present.
