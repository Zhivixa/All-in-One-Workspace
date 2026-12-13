---
name: project-management
description: "Manage registered projects, epics, planning and delivery."
---

# Project Management

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `project-management`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Resolve the registered Project and its canonical issue workflow. Use product-project-management and work-item-management for details. Do not adopt by name or select arbitrary repositories. Apply the trusted request preview and owner approval route for new structures.

## Business-first requests
Ask for product name/type and project names/categories; do not ask administrators or users to select, name or manage repositories. Derive stable keys with the installed business-name policy. Dedicated is the default; a shared software component is an explicit common business project, not an infrastructure option. Reference a registered common project identity only when the business relationship is stated and the planner verifies compatible access; no automatic cross-product sharing. Company-wide projects are independent of products. Project creation and Assistant capability enablement remain separate; use the approved owner runtime settings route for later capability changes. Show business-level preview, and require structural approval and verified native routes before writes. Never create an unbound resource or imply automatic permission changes.

## ORAX continuity
For returning to, planning or handing off an existing project, select project-context-management, project-continuity-management and project-planning-reconciliation before duplicating analysis or work. Use project-decision-management for approved decisions. Read the pinned continuity contract. A checkpoint never grants approval to execute; retain all existing authorization and domain gates.
