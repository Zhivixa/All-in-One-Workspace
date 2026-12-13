# ORAX — unified modular Assistant

One organization-owned Assistant, one shared registry and independent domain skills. Core modules are always available; optional modules are selected during installation or with the owner runtime configuration command. CI/CD requires Software Engineering, as do Software Architecture and Code Review. Hardware, manufacturing, quality, IT, infrastructure, customer support and release management can be selected independently. No separate Assistant, extra operational repositories, or role grants are created.

| Module | Scope |
| --- | --- |
| Business Management | Core |
| Product Management | Core |
| Project Management | Core |
| Documentation Management | Core |
| System Administration | Core |
| Customer Support | Optional |
| Software Engineering | Optional |
| Software Architecture | Optional; requires software-engineering |
| Code Review | Optional; requires software-engineering |
| CI/CD Management | Optional; requires software-engineering |
| Release Management | Optional |
| Hardware Engineering | Optional |
| Manufacturing Management | Optional |
| Quality Management | Optional |
| Infrastructure Management | Optional |
| IT Management | Optional |

The bootstrap reads the organization-local Assistant repository's approved `custom/assistant-policy.json` and `core/config/workspace-modules.json` at one immutable commit before routing. Configuration is a feature preference, not an authorization mechanism. GitHub permissions and reviewed fixed operation routes enforce actual access. Missing or incompatible settings deny optional execution. Existing external Actions and access are not revoked by disabling a module. Only trusted, independently scoped Automation runners may handle administrative jobs. Build jobs use a separate runner; no shared keys or arbitrary shell relay. Code editing, CI logs and issue/PR operations depend on the connected GitHub tools. Build dispatch, release, deployment, remote administration and native CAD/EDA work require separately available approved tools; no such capability is implied by a skill. Native UI or owner-approved existing routes are the fallback.

Delivery order: finish core installation and sandbox acceptance first; progressively verify optional engineering integrations. Marketplace and installed-package/device synchronization remain deferred; request-time guidance uses the stable bootstrap.

The Assistant includes primary skills for all 16 modules, existing routing/onboarding/reporting skills, and shared source-control, testing/verification, dependency-maintenance, change-management, incident-management and requirements-traceability skills. The bundled `references/skill-index.json` maps these to their relevant modules. Do not use shared skills to bypass optional-domain gates. See [Quick start](quick-start.md) for no-VM onboarding.

## Software engineering guidance
The 16 modules now route to 44 skills (including four ORAX continuity skills). Seven specialist engineering skills cover language-aware coding, application configuration, database design, legacy .NET compatibility, logging/error handling, performance and application security. Architecture, review, Git and testing retain their existing skills with enriched rules. Stack profiles are conditional: modern .NET/C#, Python, JS/TS, Node.js, React/Next.js and other languages/platforms. Existing project conventions and explicitly approved stack choices take precedence; no global platform default or new installer module. See the Assistant package `references/software-profiles/index.md` and `references/skill-index.json`. No additional executable integration is implied.

Repository-driven distribution: see [protocol 1](repository-driven-assistant.md). Local approved Assistant policy and dynamic catalog are separate from native permissions. No Marketplace or automatic installed-package rewrite; package distribution and live mobile acceptance remain pending.

## Project continuity
See [ORAX identity and philosophy](orax.md) and the Assistant's `references/project-continuity.md`. Context is project-scoped, initialized on demand with authorization and maintained using existing GitHub records. No new module, installer change or custom MCP. Existing role and domain gates apply.
