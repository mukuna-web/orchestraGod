# Deployment runbook

Run `npm ci --ignore-scripts`, `npm run generate`, `npm run verify`, `npm run test:installer`, and `npm audit`. Review generated host permissions, source pins, checksums, SBOM, and threat model. Smoke-test plan mode, missing approval, approved fixed adapter, trace verification, JSON/CSV/HTML evaluation, dashboard expansion, and Print/PDF.

Keep planning non-executing and credentials denied by default. Roll back manifest/package/generated configs together on routing drift, trace failure, source-lock mismatch, or permission regression. For unintended execution, stop adapters, preserve redacted evidence, rotate exposed credentials, identify external changes, and follow the affected system's recovery process.
