# Architecture

The router is intentionally a control plane, not a third copy of two upstream projects.

Task input flows through six typed stages:

1. Classifier: maps text to task classes and inferred risk.
2. Selector: scores host-compatible capabilities under a provider strategy.
3. Permission gate: applies deny rules, automatic grants, and explicit approvals.
4. Executor: emits a host dispatch or spawns a fixed allowlisted command without a shell.
5. Trace writer: appends redacted, hash-chained stage events.
6. Evaluator: grades route coverage, expected capability, and permission behavior.

The checked-in orchestra.manifest.json is the source of truth. Host generators and the
router both load it through the same runtime validator. sources.lock.json contains the
canonical Git URL and full forty-character commit SHA for ECC and gstack. A source sync
places detached checkouts under .orchestra/sources and verifies HEAD before use.

Trust boundaries:

- User task text is untrusted.
- Manifest and source lock JSON are untrusted until runtime validation succeeds.
- Host commands are never assembled as shell strings.
- Network and filesystem writes require explicit risk grants.
- Trace payloads are redacted before hashing or persistence.
