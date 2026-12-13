---
name: hardware-engineering
description: "Manage hardware design, electronics, PCB, mechanical design, prototypes and verification."
---

# Hardware Engineering

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `hardware-engineering`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Record requirements, interfaces, constraints, design revisions, schematic/PCB/mechanical artifacts, component selections and verification plans. Link approved native files and Issues; CAD/EDA modification, simulation and electrical measurements require actual tools and evidence. Do not claim fabrication, safety certification or validation without results. Use the configured hardware workflow; approval before changes to design baselines.
