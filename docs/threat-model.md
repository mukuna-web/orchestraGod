# Threat model

## Protected assets

- Local source trees and credentials.
- Approval intent.
- Route and evaluation integrity.
- Upstream source identity.

## Primary threats and controls

| Threat | Control |
| --- | --- |
| Prompt text triggers destructive work | Typed risk inference plus fail-closed permission gate |
| Shell injection | Fixed executable and argument arrays with shell disabled |
| Unpinned upstream drift | Full Git commit SHAs and detached HEAD verification |
| Trace tampering | SHA-256 hash chain over redacted canonical events |
| Secret leakage in traces | Boundary redaction before hashing and persistence |
| Host config drift | Generated files tested against the single manifest |
| Dependency compromise | Exact dependency lock, audit, CodeQL, Dependabot, and SBOM |

Credential access is denied by the default policy. Destructive and deployment operations
are representable but require explicit approvals supplied for the specific run.
