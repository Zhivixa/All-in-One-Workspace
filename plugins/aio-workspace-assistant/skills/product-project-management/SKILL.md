---
name: product-project-management
description: "Plan and manage products, projects and work items using automatic repository allocation."
---
# Product Project Management
Read [operating contract](../../references/operating-contract.md) and [operation checkpoints](../../references/phase1-operations.md). Verify authorized organization, registry IDs and current permissions. Read core/config/project-templates.json and product-template.json from aio-workspace-config. Accept a project name and template, or product name/type and configurable components. Allow custom project titles. Automatically plan dedicated or shared repository allocation using template policy; do not ask the administrator to choose repositories. Never adopt by name, reuse without live access verification, or expose customer data. Present the business-level plan and obtain approval for structural writes. The pure planner does not create native resources; the owner-operated executor in the organization's config repository does. Prepare the business request and use the approved separate request branch route or owner CLI. If native creation/dispatch is unavailable, report the exact blocker and preserve registry state; never invent success or request owner credentials. Only active verified resources can receive issues.

For approved business requests follow the trusted request preview bridge in the operating contract: exact one-file same-repository PR on aio-request/<request-id>, no merge. Check actual workflow evidence. Report preview and native execution separately; do not claim automatic provisioning from PR creation.

When the gateway is verified active, follow the exact digest-bound PR comment route in the operating contract after business approval. Report actual terminal status and resource IDs, never infer completion from submission. Owner CLI remains fallback. Do not ask ordinary users for credentials.
