# Reviewer training guide

1. Inspect classification primary/secondary kinds, matched terms, confidence, and inferred risks.
2. Inspect the selected capability, score, reasons, alternatives, host compatibility, and cost estimate.
3. Treat no compatible capability or an empty evaluation set as insufficient evidence; do not invent a route.
4. Verify missing risks and never bypass `approval-required` or `denied`.
5. Verify the trace chain and fixed executable/argument adapter before execution.

Use named external approval for risky execution. Calibrate reviewers on synthetic plan, approval, denial, and no-route cases. Stop when the manifest, source lock, trace, task set, or required approval cannot be verified.
