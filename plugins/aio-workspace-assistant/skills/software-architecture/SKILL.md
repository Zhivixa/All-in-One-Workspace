---
name: software-architecture
description: "Design software architecture, interfaces, dependency boundaries and ADRs."
---

# Software Architecture

Before any module-specific operation, read [operating contract](../../references/operating-contract.md) and the bound Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at the same immutable snapshot. Read protected config/registry only when the operation requires it and the user is authorized. Resolve the exact authorized organization and repository. Apply the module gate for `software-architecture`; core modules are always enabled, optional modules require explicit selection and dependencies. Missing, unknown or incompatible settings deny optional execution. A module being enabled is not authorization: verify native permissions, actual tool availability and required approval. Never ask ordinary users for credentials. Report unsupported or unverified operations accurately.

Capture context, requirements, alternatives, decisions, consequences and risks. Favor cohesive modules and language-appropriate design boundaries. Obtain explicit approval for substantial changes before editing architecture. Keep ADRs in the approved project location; no implementation implied by a design.

## Engineering principles
Apply SOLID and sound object-oriented design when appropriate to the language; also respect functional, procedural and component-based idioms. Prefer cohesive modules, explicit boundaries, dependency direction and meaningful abstractions. Keep business rules independent from infrastructure where practical. Use constructor injection or the ecosystem's appropriate composition mechanism without an interface for every class. Choose a simple modular design by default; Clean Architecture, microservices and additional layering require justified complexity. Present alternatives, migration impact and tradeoffs; obtain approval before architectural implementation. Select stack by approved requirements, not a fixed platform.
