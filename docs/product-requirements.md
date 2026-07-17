# Product requirements

## Objective

Rebuild orchestraGod as orchestra-router: a small, original, host-neutral control plane
that routes work to capabilities from SHA-pinned ECC and gstack sources.

## User journeys

1. As an operator, I can describe a task and receive a deterministic, explainable route.
2. As a security reviewer, I can see which risks require approval before anything runs.
3. As a host user, I can generate Codex, Claude Code, OpenCode, and Cursor configuration
   from one manifest without hand-maintaining four copies.
4. As a maintainer, I can update ECC or gstack by changing an exact commit SHA and can
   verify the checked-out Git object.
5. As an evaluator, I can compare ECC alone, gstack alone, and Orchestra on the same
   forty offline tasks.
6. As a release engineer, I can reproduce builds, installer tests, an SBOM, and release
   artifacts on Linux and macOS.

## Acceptance criteria

- No ECC or gstack implementation tree is committed.
- Every capability declares provider, kind, task classes, tools, risk, estimated cost,
  supported hosts, and an adapter.
- The pipeline records classification, selection, permission, execution, and evaluation
  stages in a tamper-evident JSONL trace.
- Execution defaults to dry-run and fails closed when approvals or host support are
  missing.
- The repository includes exactly forty deterministic comparison tasks.
- Unit, integration, and CLI tests meet at least 80 percent branch, function, line, and
  statement coverage.
