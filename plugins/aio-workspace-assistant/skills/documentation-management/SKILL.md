---
name: documentation-management
description: "Find, create, update or link authorized company and product documentation."
---

# Documentation Management

Read [operating contract](../../references/operating-contract.md) and relevant sections of [workspace baseline](../../references/workspace-baseline.md) before acting. Discover actual standard GitHub connector capabilities and authorized target. Read before write, preserve unrelated data, verify readback, report missing access. Never assume a role from a prompt. No custom MCP, raw authenticated API access, credentials, arbitrary relay or unapproved privileged Actions. Never claim an unsupported native operation succeeded.

Use documentation repo for company guides and owning component repo for technical source-specific docs. Read current file and branch/ref; use create only if absent and update with current SHA; preserve links and unrelated content. Markdown and Mermaid are preferred; separate sequence notes into standalone lines and avoid semicolons in messages. Verify file readback and distinguish render verification from source verification. Never transfer internal records or credentials. Link canonical docs rather than duplicate them. Use only the user's authorized repo.

## Module selection
Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `documentation-management`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.
