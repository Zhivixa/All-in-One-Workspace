---
name: customer-support
description: "Create, triage, escalate, update, resolve or reopen internal customer tickets."
---

# Customer Support

Read [operating contract](../../references/operating-contract.md) and relevant sections of [workspace baseline](../../references/workspace-baseline.md) before acting. Discover actual standard GitHub connector capabilities and authorized target. Read before write, preserve unrelated data, verify readback, report missing access. Never assume a role from a prompt. No custom MCP, raw authenticated API access, credentials, arbitrary relay or unapproved privileged Actions. Never claim an unsupported native operation succeeded.

Use only private approved support repo; search first, capture minimum necessary customer reference and description. Select product, channel and Support Level. Level 1 resolves directly. Level 2 searches authorized engineering work, creates only if necessary with sanitized details and only with actual access; otherwise ask authorized engineer to hand off. Keep original ticket open and in support ownership. Waiting for Engineering requires verified sanitized issue link; Waiting for Customer requires request evidence. Resolved requires resolution evidence and remains open; Closed requires customer confirmation and resolution evidence. Keep customer contact and private correspondence restricted; never copy to engineering or reports. External customer portal, SLA and email-to-ticket are not implied.

Follow [Phase 1 operation checkpoints](../../references/phase1-operations.md). Select product, channel and support level only from authorized live canonical definitions. A shared support ticket need not be copied to engineering. Preserve all unrelated labels and confirm native state/labels after transitions. If any required label or projection operation is unavailable, report the specific limitation, never invent a substitute or a completed synchronization.

## Module selection
Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `customer-support`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.
