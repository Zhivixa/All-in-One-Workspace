---
name: performance-scalability
description: "Assess performance and scalability with measured evidence and proportionate design."
---

# Performance Scalability

Read [operating contract](../../references/operating-contract.md), the bound Assistant repository's approved module catalog and consumer policy at the pinned snapshot, and the repository's approved conventions. Require the applicable enabled domain, native permissions, actual tools and approval before execution. Skills are guidance, not permission grants. Preserve unrelated files; verify results and disclose unavailable checks. Keep artifacts in English unless the project explicitly requires otherwise.
Applicable scope: software-engineering. Do not use this skill to bypass another disabled module or approval gate.

Establish a representative baseline, workload, latency/throughput, memory, CPU, I/O and correctness constraints. Profile where possible. Compare clear standard and optimized alternatives with time/space complexity, maintainability, risk, concurrency, cancellation, resource lifetimes and real benchmark evidence. Distinguish measured results, theoretical estimates and unknowns. Review query plans, N+1, caching consistency, contention, network calls and frontend bundle/render cost when applicable. Prefer simpler solutions without demonstrated benefit; do not introduce distributed caches, sharding, workers or microservices prematurely. Obtain approval for substantial optimization or architecture changes; use repeatable benchmarks and report regressions and limitations. Never fabricate improvement percentages.
