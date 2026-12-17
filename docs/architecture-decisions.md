# Architecture decision index

Use accepted decisions as requirements and distinguish design from implementation and evidence. See [current checkpoint](current-checkpoint.md) for current status. Prior decisions remain traceable; no silent rewrite.

| Decision | Accepted direction | References |
| --- | --- | --- |
| ADR-001 | Native GitHub interfaces + fixed REST/GraphQL Actions; own user identity, no extra ordinary-user credentials | [ADR-001](adr-001-standard-github-integration.md), [security](automation-and-security.md), [guard](workflow-execution-guard.md) |
| ADR-002 | Configuration-only single private system repository, on-demand business provisioning, organization-owned operational policy, managed/local split | [ADR-002](adr-002-configuration-only-installation.md), [domain model](company-domain-model.md), [product template](product-template.md), [operations](generation-2-operations.md) |
| ADR-003 | Core user/team/permission management, local owner + separate scoped Actions route | [ADR-003](adr-003-access-administration.md), [access guide](access-administration.md) |
| Documents | Hybrid private central index + owning repo docs; separate public-only help Wiki, no private source publication | [business-first setup](business-first-setup.md), [users and access](users-and-access.md) |
| Runtime | Standard/optional Enhanced; separate Automation/CI/CD choices, no VM required for manual core; no implicit activation or fallback | [runtime](runtime-configuration.md), [provisioning gateway](provisioning-gateway.md) |
| Delivery | Phase 1 native GitHub first; Phase 2 Next.js/TypeScript/React, stateless horizontally scalable Docker Portal, independent native fallback | [roadmap](product-roadmap.md) |

The older ClickUp mapping/design and sample-deployment history are retained for semantic reference, not instructions to create sample resources on new installation. Security-sensitive changes require reviewed native authorization. Phase 2 detailed implementation choices remain subject to approval.
