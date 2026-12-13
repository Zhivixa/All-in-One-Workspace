---
name: software-engineering
description: "Plan, inspect, edit and maintain software in authorized repositories."
---

# Software Engineering

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `software-engineering`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Associate the change with a registered Issue and repository. Read relevant source, tests, conventions and current commit. Propose architecture changes before implementation. Use supported branch/commit/PR tools with user authorization, avoid unrelated files and direct default-branch writes except the explicitly authorized operational-solo exception defined by Source Control. Link exact commit, review and test evidence; do not claim compilation without a verified result. Route pipeline changes to CI/CD Management when enabled.

## Stack selection
Inspect the actual project first. Follow the [coding standards](../coding-standards/SKILL.md) and [language profiles](../../references/software-profiles/index.md). Use the applicable specialist skills for configuration, data, logging, performance, security and legacy compatibility. A project or organization can prefer modern .NET, Python or web stacks, but no language, runtime, operating system or vendor is a mandatory global default. Do not impose a new stack on an existing repository. Native tool availability, authorization and applicable module gates remain mandatory.
