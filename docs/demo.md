# Two-minute demo

The runnable demo is demo/demo.sh. It is deterministic, makes no network calls, and
finishes in well under two minutes after npm run build.

## Presenter timing

- 0:00–0:15: Validate the manifest and point out the twelve typed capabilities.
- 0:15–0:40: Route browser QA to gstack.qa and show the five trace stages.
- 0:40–1:00: Attempt production deployment without grants; show the fail-closed gate.
- 1:00–1:30: Compare ECC, gstack, and Orchestra on the forty fixed tasks.
- 1:30–1:50: Generate native Codex, Claude Code, OpenCode, and Cursor configuration.
- 1:50–2:00: Close on the two immutable upstream SHAs and SBOM-backed release.

Run:

    npm run demo
