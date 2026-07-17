# Security policy

## Supported versions

Security fixes are applied to the latest released minor version.

## Reporting

Use the repository's private GitHub security-advisory flow. Do not disclose credentials,
proof-of-concept secrets, or active exploitation details in a public issue.

## Design defaults

- Credential access is denied.
- Writes, subprocesses, destructive work, deployments, and network writes require
  explicit approval in execute mode.
- Commands are fixed argument arrays and never shell strings.
- Traces are redacted before being hash-chained or persisted.
- Upstreams and JavaScript dependencies are pinned to immutable identities.
