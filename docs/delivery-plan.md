# Current delivery priority — generation 2

> Current status: [2026-12-10 checkpoint](current-checkpoint.md) and [verification index](verification-index.md). Historical status statements below remain dated evidence; follow the latest verified continuation queue. See [continuity rules](maintenance-and-evidence.md).

Freeze the 0.3.0 source candidate and keep [release readiness](installer-release-candidate.md) as the current acceptance record. No dedicated VM is required for [Hosted/manual evaluation](quick-start.md). Defer optional execution, device distribution and Portal work; do not repeat prior successful legacy tests. Historical phase planning follows.

---

# Delivery plan and acceptance

The owner-approved [two-phase product roadmap](product-roadmap.md) takes precedence for release scope. Phase 1 is native GitHub plus the AI Assistant, including independent company deployment and mobile operation acceptance. Phase 2 is the optional custom Portal with horizontal scaling and multi-datacenter availability. Portal development is not on the Phase 1 critical path.

## Phase 1 internal workstreams

| Workstream | Deliverable | State |
|---|---|---|
| 1 | ADR, mapping, role views, layered design, Mermaid diagrams | Authored |
| 2 | Generic baseline JSON, six issue forms, five draft checklists | Starter authored |
| 3 | Repository/Project definitions, role permissions and product catalog | v0.2.0 preview; initial Windows native deployment verified |
| 4 | Direct connector lifecycle and reporting POC | Pending |
| 5 | Native event trigger and least-privilege Project projection POC | Pending |
| 6 | Skills-only All-in-One Workspace Assistant and adapted command library | Pending |
| 7 | Independent deployment, Free-plan/role/device validation | Pending |
| 8 | Optional migration and ClickUp retirement | Pending approval after acceptance |

See [domain model](company-domain-model.md) and [deployment model](company-template-deployment.md). Workstream 3 includes native template inventory, copy/rebind tests, target catalog, dry-run plan and independent organization provisioning. No full-organization native template is assumed.

## v0.2.0 progress

The [offline planner](template-as-code.md) and role starters are implemented. Twenty-one pure-function checks passed against fictional inventory in the authoring runtime. The initial planner was offline-only. Subsequent candidate installer work adds local administrator deployment; bootstrap validation and offline CI have passed, but full live deployment remains unverified. No elevated Actions credentials are enabled.

## Business rules and Actions preparation

[Business rules](business-rules.md), [issue policy validator](../tools/issue-policy.mjs) and [operation routing / Action contracts](action-design.md) are authored. Seventeen pure-function policy tests passed; no live Action or elevated credentials installed. Validate all new rules, native role/field behavior and actual connector event path before implementation of write Actions. Structure and policy precede native automation.

## Acceptance gates

1. Deploy generic template into disposable independent Organization, no production writes. Validate actual Free-plan features, six workflows, twelve logical types, eight fields, eleven views, six forms and five checklists; report native vs fallback.
2. Validate repeated deployment and rename safety: two organizations, multiple products and duplicate names, dynamically resolved IDs, no leaked credentials or cross-company writes.
3. Exercise existing issue search, description/assignment/field updates, status moves, failed review, close/reopen, epic links and support escalation without duplicates. Test permission denial and incomplete data.
4. Test direct connector tool availability, event actor/provenance, Actions trigger from actual connector, least-privilege credentials, fixed operation allowlist, duplicate events, concurrent updates and verification. Deny elevated operations without trustworthy identity.
5. Demonstrate technical, management and support user journeys on supported mobile and desktop/web clients; no additional token/CLI for normal users; native UI fallback if unavailable.
6. Validate report accuracy, code/customer confidentiality, support handoff, documentation access, packaging and update/rollback. No private planning or real customer data in release.
7. Compare maintenance effort, usability, quotas and feature gaps against ClickUp. Obtain explicit migration approval before retiring ClickUp.

## Initial POC boundary

Starter files are not deployed native Projects, Actions or repositories. No repository creation or Project management tools are currently exposed in the standard connector. An administrator may need to create a disposable repo and Projects through GitHub UI, then import the approved files. Do not imply the connector can automate unavailable operations. No credentials or running privileged workflow until the authorization tests pass.

## Assistant preview

The 13-skill Assistant 0.1.3 source and acceptance guide are included. The guided-tour skill teaches role-specific concepts and administrator/user onboarding from the public documentation; actual guided behavior remains unverified. Live testing, actual role/device validation, and write Actions remain pending. A manual offline validation Action starter is included.

## Administrator-only credentials acceptance requirement

The owner approved [administrator installation and user onboarding](administrator-installation.md). All ordinary user groups must use their own ChatGPT and standard GitHub sign-in without additional token configuration. Company-owned protected credentials and trustworthy actor checks are mandatory for elevated Actions. Verify separate users, private plugin distribution and both desktop/mobile. No live pass claimed yet.

## Repository provisioning starter

The inactive company-owned starter now includes plan, metadata-only inspect and digest-bound apply modes, with 16 pure execution-context checks passed in the authoring runtime. Live runner execution, independent access/code review, actual API creation and all other deployment gates remain pending. See [Repository provisioning](repository-provisioning.md).

## Installer finalization and platform acceptance

The bootstrap configuration was installed in an independent disposable organization. The `Validate Company Template` workflow completed successfully, including offline planner, issue policy, repository provisioning, provisioning-context and fictional dry-run steps. This does not establish full native resource deployment. The shared candidate engine adds a read-only full deployment preflight and validates required template assets, references, field types, privacy constraints and the live Projects schema before writes. Seven new validation cases passed in the authoring JavaScript runtime; the initial candidate CI run has now completed successfully.

Windows PowerShell is the primary administrator-operated end-to-end test. Keep Linux/Ubuntu and macOS Bash scripts and installation documentation synchronized with the shared pinned engine, but defer full local installation and authentication testing for those platforms. Their pending status does not block Windows-only acceptance. Initial Windows preflight and full deployment passed. Repeat full deployment/resume, reset/redeployment and security acceptance gates remain pending. Do not certify untested platforms or enable privileged credentials based on offline tests. The candidate is isolated from the published main branch until review.

The [candidate CI run](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47886460846) succeeded on all three runners (Windows, Ubuntu, macOS) at commit `523caf81f21347574e1f420533566d4cf6ec3609`: Node syntax, 17 bootstrap and 19 deployment/source checks, and platform-specific launcher syntax passed. The subsequently synchronized launcher pins are tracked by [run 47887428250](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47887428250), which completed with overall failure: Windows and Ubuntu passed, while macOS was cancelled. No macOS code failure is established; final pinned macOS validation remains pending. These are offline checks, not live installation certification.

## Windows initial deployment acceptance — 2026-12-07

The administrator successfully ran the pinned Windows candidate in a disposable organization with an existing bootstrap repository. Local prerequisite detection, browser authorization, target identity confirmation, bootstrap resume and initial full deployment completed. Installer readback and the private installation registry recorded 10 private repositories (including the bootstrap), four teams and eight Projects. An independent connector inventory matched all ten repository IDs and private visibility; team and Project receipts, field names, repository links and named view layouts were read from the registry. The bootstrap validation workflow completed successfully again. Direct independent team/Project API checks, actual work-item audit execution, view filters/grouping, Project collaborator access, separate-role tests, repeated full-deployment idempotency, reset/redeployment and elevated operations remain unverified. Linux/macOS end-to-end acceptance is deferred. This is a successful initial Windows deployment, not a production release certification. Do not publish private installation receipts or credentials.

## Phase 2 boundary

The Portal is deferred until Phase 1 is operational. See the [product roadmap](product-roadmap.md#phase-2--custom-portal) for role-based graphical access, GitHub fallback, Docker replicas, external load balancing, cross-replica session design and multi-datacenter failover acceptance requirements. Detailed implementation and architecture choices require separate review.

## Repeat deployment acceptance — 2026-12-07

The administrator completed a second full Windows deployment using the same pinned candidate and existing bootstrap. The installer reported 10 repositories, four teams and eight Projects. Independent repository inventory matched the original private resources; the installation registry blob and every recorded resource ID remained unchanged. Resource idempotency passed. This does not mean no receipt commits, permission requests or validation workflow dispatches occurred. The installed read-only audit was dispatched successfully and its actual runner result remained pending at the time of this record. Reset and broader role/automation acceptance remain pending.
