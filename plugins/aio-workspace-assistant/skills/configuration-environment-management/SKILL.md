---
name: configuration-environment-management
description: "Design environment-specific application settings, validation and business reference data."
---

# Configuration Environment Management

Read [operating contract](../../references/operating-contract.md), the bound Assistant repository's approved module catalog and consumer policy at the pinned snapshot, and the repository's approved conventions. Require the applicable enabled domain, native permissions, actual tools and approval before execution. Skills are guidance, not permission grants. Preserve unrelated files; verify results and disclose unavailable checks. Keep artifacts in English unless the project explicitly requires otherwise.
Applicable scope: software-engineering. Do not use this skill to bypass another disabled module or approval gate.

Separate changeable operational settings (endpoints, timeouts, limits, logging, retry policies) from real algorithmic constants. Define precedence, typed/schema validation, safe defaults, restart/reload behavior and environment-specific overrides. Keep secrets in approved secret stores or injection; never commit or expose production values, including frontend build-time/public variables. Treat mutable business reference data separately: use appropriate files, database or services, effective dates/versioning and audit history only as needed. Keep deployment configuration portable where practical. Use the stack-specific profile for examples; do not impose a particular config library or storage engine. Propose significant architecture changes for approval before implementing.
