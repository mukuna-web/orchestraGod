# Outcome metrics

Track task coverage, classification accuracy, risk recall, average estimated cost, no-route/insufficient-evidence rate, approval-required rate, denied rate, trace verification rate, analysis time saved, and findings accepted by reviewers. Add execution success only for approved fixed adapters.

Report task-set version, manifest hash, sample size, and strategy. High coverage is not automatically safe; risk recall and approval integrity are release gates. Suggested demo targets: 100% risk recall on the declared suite, zero approval bypasses, zero unexplained identity counterfactual changes, and 100% trace verification.

All export formats must preserve the evidence status. Treat `insufficient` as abstention, not a zero-performing run. When a task set contains no expected risk labels, risk recall is unavailable and must never be converted into a perfect score.
