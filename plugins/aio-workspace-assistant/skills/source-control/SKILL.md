---
name: source-control
description: "Manage Git branches, commits, pull requests and source traceability."
---

# Source Control

Read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved module catalog and consumer policy at the pinned snapshot. Applicable scope: software-engineering. For any technical or optional domain execution, require the relevant enabled module and all dependencies; these shared skills do not enable modules or grant native permissions. Resolve the exact authorized organization/repository and actual tool capabilities. Missing settings or permission deny execution; read-only generic planning is not approval to act.

Resolve the authorized repository, Issue, current base/head and existing branch. Read the diff before editing; normally use a dedicated branch and small commits, preserve unrelated changes and never force-push, rewrite history or bypass review. Link the issue and immutable SHA, report PR and checks separately. Native merge requires explicit authorization and required checks; no credential collection or arbitrary execution.

## Repository contribution and maintenance policy
Default to lightweight GitHub Flow with short-lived feature/fix branches and reviewed PRs. Keep release/<major>.x only for maintained versions; record support lifecycle and use version tags. Review hotfix/backport/forward-port needs, with tests for each target. Do not mandate permanent develop branches. For an operational solo repository only, a direct default-branch commit is an exception requiring explicit approved repository policy, current user authorization, native permissions, scoped changes and applicable checks. Never apply that exception to system/config/Assistant repositories or override required reviews/protections. Team repositories use PRs and configured checks. No force push, protection changes or automatic merge/deploy.
