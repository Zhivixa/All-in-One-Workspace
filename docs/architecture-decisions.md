# Architecture decision index

Use accepted decisions as requirements and distinguish design from implementation and evidence. See [current checkpoint](current-checkpoint.md) for current status. Prior decisions remain traceable; no silent rewrite.

| Decision | Accepted direction | References |
| --- | --- | --- |
| ADR-001 | Standard GitHub plugin + native fixed REST/GraphQL Actions; own user identity, no custom MCP or ordinary-user tokens | [ADR-001](adr-001-standard-github-integration.md), [security](automation-and-security.md), [guard](workflow-execution-guard.md) |
| ADR-002 | Configuration-only two private repos, on-demand business provisioning, independent organization-owned Assistant, managed/local split | [ADR-002](adr-002-configuration-only-installation.md), [domain model](company-domain-model.md), [product template](product-template.md), [operations](generation-2-operations.md) |
| ADR-003 | Core user/team/permission management, local owner + separate scoped Actions route | [ADR-003](adr-003-access-administration.md), [access guide](access-administration.md) |
| ADR-004 | ORAX identity and additive, project-scoped continuity via four skills, no custom MCP/runtime or installer change | [ADR-004](adr-004-orax-continuity.md), [ORAX](orax.md) |
| Distribution | One small private loader, organization-local immutable snapshot, 16 modules; 40 baseline skills, 44 in ORAX candidate, language-aware instructions, no manual ZIP requirement | [repository-driven Assistant](repository-driven-assistant.md), [modules](modular-assistant.md) |
| Documents | Hybrid private central index + owning repo docs; separate public-only help Wiki, no private source publication | [business-first setup](business-first-setup.md), [users and access](users-and-access.md) |
| Runtime | Standard/optional Enhanced; separate Automation/CI/CD choices, no VM required for manual core; no implicit activation or fallback | [runtime](runtime-configuration.md), [provisioning gateway](provisioning-gateway.md) |
| Delivery | Phase 1 native GitHub/Assistant first; Phase 2 Next.js/TypeScript/React, stateless horizontally scalable Docker Portal, independent native fallback | [roadmap](product-roadmap.md) |

The older ClickUp mapping/design and sample-deployment history are retained for semantic reference, not instructions to create sample resources on new installation. Security-sensitive changes require reviewed native authorization. Phase 2 detailed implementation choices remain subject to approval.
