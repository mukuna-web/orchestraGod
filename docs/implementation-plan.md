# Implementation plan

| Milestone | Test target | RED evidence | GREEN evidence |
| --- | --- | --- | --- |
| Typed manifest and classifier | manifest and router unit tests | `f9d0fc9`: source modules absent | `160b4cd`: validation and deterministic classification pass |
| Permission and execution pipeline | permission and executor tests | `f9d0fc9`: source modules absent | `160b4cd`: fail-closed plan/execute gate passes |
| Trace and evaluator | trace and eval tests | `f9d0fc9`: source modules absent | `160b4cd`, `14ea8d2`: trace chain and 40-task comparison pass |
| Host configuration generation | generator tests | `745883d`: generator absent | Native output generated from one manifest for all four hosts |
| SHA-pinned source adapters | source tests | `f9d0fc9`: source modules absent | Full-SHA and upstream URL validation pass |
| CLI, installer, CI, SBOM, demo | CLI and installer integration tests | `7825627`, `6365f14`: commands and installer absent | CLI, packaged installer, pinned CI, SBOM, and demo pass |

The implementation followed the rows above. The same behavior tests were preserved from
RED to GREEN. Exact command results and coverage are recorded in
`docs/testing/orchestra-router.tdd.md`.
