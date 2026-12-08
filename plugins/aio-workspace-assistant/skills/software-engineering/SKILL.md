---
name: software-engineering
description: "Plan, inspect, edit and maintain software in authorized repositories."
---

# Software Engineering

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the target organization's installed `custom/runtime-settings.json` and `core/config/workspace-modules.json` in `aio-workspace-config`. Resolve the exact authorized organization and repository. Apply the module gate for `software-engineering`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Associate the change with a registered Issue and repository. Read relevant source, tests, conventions and current commit. Propose architecture changes before implementation. Use supported branch/commit/PR tools with user authorization, avoid unrelated files and direct default-branch writes. Link exact commit, review and test evidence; do not claim compilation without a verified result. Route pipeline changes to CI/CD Management when enabled.
