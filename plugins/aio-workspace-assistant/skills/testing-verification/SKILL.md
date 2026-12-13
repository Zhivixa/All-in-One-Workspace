---
name: testing-verification
description: "Design and assess test plans and objective verification across software, hardware and production."
---

# Testing Verification

Read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved module catalog and consumer policy at the pinned snapshot. Applicable scope: software-engineering, hardware-engineering, manufacturing-management, quality-management, cicd-management. For any technical or optional domain execution, require the relevant enabled module and all dependencies; these shared skills do not enable modules or grant native permissions. Resolve the exact authorized organization/repository and actual tool capabilities. Missing settings or permission deny execution; read-only generic planning is not approval to act.

Select the domain appropriate to the operation, require its module to be enabled. Define acceptance criteria, inputs, environment, expected result and actual evidence. For software, use exact commit, tests and CI job; for hardware, record design revision, measurement conditions, instruments and tolerances; for production, record lot/revision and inspection evidence. Distinguish planned, executed, passed, failed and unknown. Never mark a task Done based only on a test plan or a queued run.

## Software testing strategy
Select risk-based unit, integration, end-to-end and regression tests; avoid arbitrary universal coverage targets. Preserve actual framework, isolation and deterministic fixtures. Prefer regression coverage for significant fixes. Use approved stack tools, not a universal test framework. Existing relevant tests may be executed within authorized scope. Creating/modifying test files requires explicit approval (a request expressly including those tests is sufficient); do not silently expand scope. Include scenarios, dependencies, fixtures, commands, exact revision and actual outcomes. Explain important untested behavior. For stack-specific examples see [language profiles](../../references/software-profiles/index.md).
