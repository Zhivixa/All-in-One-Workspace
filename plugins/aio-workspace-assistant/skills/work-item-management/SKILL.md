---
name: work-item-management
description: "Search, create, assign, edit, close and reopen GitHub issues and work items."
---

# Work Item Management

Read [operating contract](../../references/operating-contract.md) and relevant sections of [workspace baseline](../../references/workspace-baseline.md) before acting. Discover actual standard GitHub connector capabilities and authorized target. Read before write, preserve unrelated data, verify readback, report missing access. Never assume a role from a prompt. No custom MCP, raw authenticated API access, credentials, arbitrary relay or unapproved privileged Actions. Never claim an unsupported native operation succeeded.

Resolve repo and issue number plus returned identity. Search for duplicates before creating. Select allowed type, role and workflow from baseline and live configuration. Use approved issue form sections and current labels; do not create labels implicitly or silently approximate missing field definitions. For a patch, read current body, labels, assignees, milestone and state; preserve unrelated values. Use direct standard tools for create/update/comment when supported. Verify exact returned/read-back data. Native issue type, sub-issue, dependency, custom field and project membership changes require exposed tools or an approved mechanism; explicit text references are not native relations. For a close/reopen follow workflow-management.

Follow [Phase 1 operation checkpoints](../../references/phase1-operations.md). Canonical allowed types and stages come from the authoritative business rules, not merely the presence of legacy labels. Verify both issue state and exact current labels after a mutation. Report absent canonical labels or unverified Project projection explicitly, and never count a dispatch receipt as a successful audit.

Generation 2: require one registry-bound primary Project. Read its project key and repository IDs, then apply the project:<key> label along with its canonical workflow, stage, type and required product association. A shared repository is not sufficient to infer a Project. Never auto-create or relabel a route to expose restricted data. Confirm actual permissions and read back the issue; a queued or scheduled projection is not a completed Project update.
