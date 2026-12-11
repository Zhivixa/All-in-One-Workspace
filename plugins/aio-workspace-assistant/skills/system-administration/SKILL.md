---
name: system-administration
description: "Manage workspace configuration and administration through approved owner routes."
---

# System Administration

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `system-administration`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Read installed configuration, identify exact organization/repository IDs and owner authority. Use the owner runtime CLI for module/runner preferences, or guide the owner through native settings. No secret collection, arbitrary elevated relay, credential migration or automatic permission changes. For an explicit authorized user/team/access request, use the fixed owner-reviewed access administration route below; never grant protected configuration access or promote an owner.

## User, team and access management

Use the fixed request engine described in the private configuration repository at core/docs/access-administration.md when the administrator is authorized to read it. Operations: audit, audit-user, invite-user, remove-user, create-team, update-team, delete-team, set-team-member, remove-team-member, grant-team-access, revoke-team-access, grant-user-access, revoke-user-access. Prepare only the requested typed JSON, show the intended change and existing/remaining effective access, then guide the authenticated owner through core/tools/run-workspace-access.mjs preview and exact ACCESS digest approval. Keep email invitations in a local private request file, never in a repository/PR. Do not claim live success without the native receipt. Read-only Assistant access, owner-only config and non-owner membership constraints are mandatory. Empty-team deletion only. Automatic chat execution is unavailable until a separately approved scoped access gateway is deployed and verified. No ordinary-user credentials or broad administrative App expansion.
