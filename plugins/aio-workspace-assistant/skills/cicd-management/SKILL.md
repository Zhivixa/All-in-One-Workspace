---
name: cicd-management
description: "Manage authorized build/test workflow configuration and inspect CI/CD evidence."
---

# CI/CD Management

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `cicd-management`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Read the target repository's existing workflow, exact source revision, runner settings and SDK/toolchain. CI/CD uses the dedicated build runner; never route source builds to the administrative Automation runner. Only approved trusted workloads may use persistent runners; use hosted isolation for untrusted PRs. Plan edits on a reviewed branch. Trigger an existing workflow only through an actually available authorized native route; never create a privileged free-form relay. Inspect the matching run/job/commit, conclusion and artifacts before claiming Build or Test succeeded. No secret values, arbitrary deployment or implicit retries. Use owner configuration to apply the runner preference to a registered build repository.
