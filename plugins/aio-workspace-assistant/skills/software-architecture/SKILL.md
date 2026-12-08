---
name: software-architecture
description: "Design software architecture, interfaces, dependency boundaries and ADRs."
---

# Software Architecture

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the target organization's installed `custom/runtime-settings.json` and `core/config/workspace-modules.json` in `aio-workspace-config`. Resolve the exact authorized organization and repository. Apply the module gate for `software-architecture`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Capture context, requirements, alternatives, decisions, consequences and risks. Favor cohesive modules and appropriate SOLID boundaries. Obtain explicit approval for substantial changes before editing architecture. Keep ADRs in the approved project location; no implementation implied by a design.
