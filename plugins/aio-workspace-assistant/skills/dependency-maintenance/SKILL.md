---
name: dependency-maintenance
description: "Review software packages, SDKs, tools and version lifecycle."
---

# Dependency Maintenance

Read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved module catalog and consumer policy at the pinned snapshot. Applicable scope: software-engineering. For any technical or optional domain execution, require the relevant enabled module and all dependencies; these shared skills do not enable modules or grant native permissions. Resolve the exact authorized organization/repository and actual tool capabilities. Missing settings or permission deny execution; read-only generic planning is not approval to act.

Read actual dependency manifests and lockfiles. Verify supported versions, security advisories, licensing and compatibility from authoritative sources when available. Propose bounded updates with tests and rollback; do not update unrelated packages or claim current vulnerabilities without evidence. Use the authorized PR route, never install untrusted scripts on administrative runners.
