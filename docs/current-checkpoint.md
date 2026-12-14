# Current project checkpoint — 2026-12-10 (US Eastern)

**Template 0.3.0 / Assistant 0.3.0 release candidate. Phase 1 finalization; not production certified.** This document is the current project handoff. Older checkpoints and historical status tables are retained as dated evidence, not instructions to repeat completed work.



## Unified Project Context & Continuity Standard — 2026-12-14

Owner approved an agent-independent repository-owned continuity standard with standalone and registered profiles. ORAX remains optional; registered schema 1 and existing modules and authorization gates are unchanged. Source guidance and acceptance coverage updated; no signed release, installer pin, installed organization or device activation change. Next: verify source CI and explicitly scoped cross-agent, registered-project and mobile acceptance before promotion. See the [continuity contract](../plugins/aio-workspace-assistant/references/project-continuity.md).

## Owner-approved conversational guide standard — 2026-12-13

The owner approved Administrator Guide revision `c2ae3c31197659705c2d6914a5c15282b982c160` as the reference for reusable multilingual conversational examples. Record the [documentation standard](conversational-example-standard.md) and apply it to the ORAX User Guide: 85 examples in 13 ordered stages, retaining domain coverage, fictional company continuity, English/Spanish/Persian column order, Persian RTL and embedded Latin LTR. No formal prompt engineering required. Current active source is main; prior branch and pin history below is historical. Current pinned installer CI [49136923078](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/49136923078) completed successfully on Windows, Ubuntu and macOS; no new live installation, deployment, release or privilege changes. Documentation-only change; installer and skills unchanged. Next: scoped owner-pilot and independent-user acceptance when explicitly authorized.

## Administrator and ORAX onboarding correction — 2026-12-13

Owner requested a single ORAX user guide, a role-appropriate fundamentals overview and a one-command Administrator Guide for independent organization setup. Restore PowerShell/Bash instructions for generation 2, not historical reset/redeploy behavior. The default initial products/projects selection is No; the optional private Document Center defaults Yes. Both system repositories contain the managed configuration or ORAX guidance; no sample operational data, automatic user grants or ChatGPT plugin activation. Users install the organization-local bootstrap independently. The previously reviewed launcher/engine/asset pins in historical sections below are superseded for new candidate installation by launcher `6551ba3190e45fcba75e7e114aa97ae6ada52b08`, engine `feaa1f771f862090f2813d1e62f8a28bfe857032` and managed asset snapshot `112de961e7ff2015da70ddf9205e7c87dfe58fe6`. Only executable pin strings changed; existing install and permission logic is retained. The snapshot includes 16 modules/44 indexed skills and ORAX display name in both manifests. Prior main CI run [49132515954](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/49132515954) completed successfully at `e44ecddfb10bca3fd7227099072cfeba1770d4d7`; the new pin chain requires current regression verification and scoped live installation/independent user acceptance. No stable release, signed update, organization install or device activation performed. Public guide is the canonical one-command entry point; the installed snapshot's administrator page links back to it to avoid a self-referential commit hash. Main is the sole active development branch.

## Current consolidation checkpoint — 2026-12-13

The owner approved source consolidation into the single active branch `main`. ORAX PR [#2](https://github.com/Zhivixa/All-in-One-Workspace/pull/2) merged into installer-finalization at `d28395e1ac18aca5b112978bb345ab832a4560e2`; installer-finalization PR [#1](https://github.com/Zhivixa/All-in-One-Workspace/pull/1) merged into main at `b920d52dc1a2945c323ff10a42c79edec05e2176`. Main readback verified the original workspace diagram with ORAX in the assistant block, 16 modules/44 skills and retained package identity. The earlier branch-specific records below are historical evidence, not instructions to switch away from main. The validation push filter is moved to main; no test steps, permissions or execution logic change. [Candidate CI run 49132377408](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/49132377408) was in progress at consolidation; do not claim a pass until the terminal result is verified. Next: verify current CI, ORAX live continuity and independent-role/mobile acceptance, then follow the existing explicitly approved release route. Preview release metadata, signed release state, installed organization resources and plugin activation are unchanged. Historical branches are retained, not active development targets.

## Resume in this order

1. Read this checkpoint, [verification index](verification-index.md), [architecture decisions](architecture-decisions.md) and [evidence maintenance](maintenance-and-evidence.md).
2. Verify the current candidate branch and immutable executable pin. Reconcile the authorized organization's private registry, installed receipts, native inventory, actor permissions and recovery lock. Do not adopt resources by name alone.
3. Continue the first unfinished gate below. Test only new behavior, missing acceptance, or actual drift. Stop and reconcile ambiguous writes before retrying. No reset or reinstall merely to repeat evidence.
4. Update the checkpoint, acceptance/defect evidence, decision record and affected guide before ending material work.

## Reviewed source and installation boundary

| Item | Reviewed state |
| --- | --- |
| Active source branch | installer-finalization |
| Reviewed executable launcher revision | `1c2a46cd5432c4c71f8fb561980f7f6c04c4a536` |
| Bootstrap engine | `e6b1a10c552733dfeab080908d284450d0c068bd` |
| Managed asset pin | `95cd4252cd0f72bd34c731e87760bae3b53547bd` |
| Full executable CI | [48711406631](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/48711406631): Windows, Ubuntu and macOS completed/success |
| Evidence baseline before this documentation consolidation | `f21b42146d9bb903f8163198fbc2c202a31c1112` |
| Installed generation | 0.3.0, earlier managed source `01293d1c32f98cbb1aa8cacafe6e17a547eb5674`; new managed access assets not deployed |
| Published main | Prior 0.2.0 / 0.1.3 preview; stable publication not approved |
| Assistant distribution | Owner private personal loader updated to 0.3.0; independent account creation/activation and plan/device tests pending |
| Runtime | Standard; no optional modules selected; self-hosted Automation configured but not ready; CI/CD not configured. Local owner acceptance needs no VM. |
| Privileged automation | Access gateway source included but not activated/live verified; provisioning/sync and signed automatic updates not certified in this generation |

Source implementation, installed managed assets, private ChatGPT package, runtime activation and live acceptance are different states. Never infer one from another. Obtain exact private identities from authorized native sources, not public documentation.

## Architecture in force

Phase 1 is native GitHub and an organization-owned modular Assistant. GitHub is authoritative. Direct supported connector operations first; fixed REST for native organization/repository operations and GraphQL for Project V2 operations through reviewed owner CLI/Actions where required. No generic privileged relay, custom MCP or extra ordinary-user tokens. The default install creates two private system repositories only. Products are business entities; one customizable product template chooses components and deterministic dedicated/shared repositories, with real Issues and canonical routing. A single Assistant has 16 modules (5 core, 11 optional), 40 skills (39 routed plus compatibility router), conditional engineering guidance and one small repository loader. Managed core is separate from custom, registry and catalog. Hybrid docs: private internal Document Center, project-owned docs, viewer-scoped discovery, separate public help index/Wiki. Security: native permissions, owner-only config, read-only Assistant, independent scoped Apps, approval digests, execution deadlines/replay guards, readback and recovery journals. Access management is part of core System Administration; see [ADR-003](adr-003-access-administration.md).

Phase 2 Portal uses approved Next.js/TypeScript/React, stateless Docker replicas across hosts/datacenters and external load balancing. GitHub remains authoritative; native UI and Assistant do not depend on Portal. Detailed session/authentication design still requires review. See [roadmap](product-roadmap.md).

## Current native footprint

One authorized disposable environment: two private system repositories, one registered Product, two private business repositories, two private Projects, one completed synthetic Issue, one private Document Center, two public help-only repositories (hub and published Wiki), one reader team with three verified Read grants. Native registry/repository readback and owner team CLI receipts support this footprint. Connector does not independently enumerate organization teams. No retained operation lock at last verification. No independent reader membership/effective access yet. Do not recreate the existing fixture.

## Continuation queue

| Gate | State | Next action |
| --- | --- | --- |
| Minimal installation and core identity | Verified checked scope | Preserve; no reinstall |
| Product/Project creation | Verified via narrow journal recovery | Keep existing resources; clean uninterrupted provisioning not separately established |
| Manual registered Issue lifecycle | Verified | Keep completed fixture |
| Private Document Center and public Wiki | Verified structural/publication scope | Independent document discovery and Wiki edit restriction pending |
| Access team creation, three read grants, corrected lock release | Verified live | Preserve team and grants |
| Access invitation sending | Waived by owner; not live verified | Do not repeat; actual membership/access is a prerequisite, not assumed. |
| Effective permissions, revoke, team update/delete | Pending; not a pre-release Sandbox reader gate | Actual allowed/denied access required at company onboarding; remaining unverified lifecycle/automation stays restricted. |
| Independent Assistant and docs | Deferred to real-company onboarding; not verified | Separate account, preferably ChatGPT Free where available; own GitHub connection, private loader creation from approved source, activation, enabled/disabled modules, permitted/denied reads, viewer-scoped docs, Wiki restrictions and web/mobile. |
| Managed access upgrade and automated gateway | Pending | Review exact non-destructive managed upgrade preserving local state; ready Automation runner, separate selected-repository Access App, explicit owner activation, native preview/apply and denial/replay tests. |
| Initial limited release approval | NEXT | Finalize reviewed source; review license, release authority and limitations; approve first company preview separately. No stable certification yet. |
| Portal | Deferred Phase 2 | Detailed design only after Phase 1; no Portal prerequisite. |

Next: finalize the limited Master Template release and review distribution/license; prepare a read-only installation preview in the first explicitly selected real organization. Independent account onboarding/acceptance moves to that organization's authorized users. Do not invite a Sandbox user, modify production or enable unverified access automation. Real-company grants use native GitHub settings pending approved wider access-engine support.

Previous successful evidence is reusable within its stated scope; do not treat mock CI, partial recovery, cancelled runs or owner tests as equivalent to all production or independent-user acceptance. See [verification index](verification-index.md) for the exact limitations.

## Owner-approved rollout strategy — 2026-12-10 (US Eastern)

The owner elected not to perform a separate independent account invitation/installation test in the disposable Sandbox. Finalize the reusable Master Template first, then use it in each separately authorized existing real company organization. Independent reader and Assistant acceptance is deferred to actual organization onboarding, not waived as a security requirement and not marked passed. The prior invitation-engine test waiver remains in force. Preserve the existing Sandbox and all accepted evidence; do not create additional test users or repeat successful tests merely for finalization.

Each company receives its own two private system repositories, managed Assistant source, local configuration, module policy and independent native GitHub access. Business repositories and Projects are created only on demand. The owner grants the intended teams/users native Read on their own Assistant repository and only the required roles on operational repositories; protected configuration remains owner-only. Native membership alone does not confer every repository permission. Users connect their own GitHub identities in their own eligible ChatGPT accounts and use the organization repository's approved core/bootstrap-plugin/ files with Plugin Creator to create/activate the private loader. No manual ZIP step is required by the design; installation/activation and plan/tool availability must be verified during real onboarding. No cross-company access or centrally shared admin credential. Native UI remains the fallback.

Release next: review the immutable executable candidate and remaining limitations, choose license/distribution and release authorization, then prepare an explicitly scoped initial company installation preview (verify owner, exact organization ID, existing repository collisions and base repository permission). Do not install into any company merely because it was mentioned. The initial release should be an explicitly limited owner-pilot/preview until real user acceptance; no claim of full stable production certification. The local access mutation CLI and automated Access App remain Sandbox-only in the reviewed source. Real-company membership and grants use native GitHub administration for now; do not weaken those guards or enable unverified privileged automation. Owner local business provisioning has a separate explicit non-Sandbox owner-pilot route. Optional signed automatic updates, gateways and scheduled execution remain disabled/preview until independently accepted. The real-company reader test must verify allowed/denied access, loader creation/activation, enabled modules, document discovery and representative permitted operations before broader onboarding. No production deployment, permission or account change performed by this decision.

## 2026-12-13 — ORAX extension checkpoint (separate candidate branch)
Owner approved ORAX (Orchestrate, Remember, Act, Extend) and the skills-only project continuity design. Source implementation: [`2d7ccf3`](https://github.com/Zhivixa/All-in-One-Workspace/commit/2d7ccf33a532a8176227e8c7b838c1584bb2eef7) on `feature/orax-project-continuity`; 16 modules, 44 routed skills, two data schemas and root README SVG. Existing installer-finalization executable, prior installed receipts and acceptance results are unchanged. Source diff scoped to Assistant/Loader, their test and docs; JSON parsing/routing count checked. Node regression suite, live multi-project recovery, role isolation and bootstrap name update not yet verified. Next: review branch and new acceptance cases, run targeted regression suite; merge/release only through approved route. No live organization, installed plugin or private operational data changed. Reader-safe organization-local continuity sync deferred until an explicitly authorized target/release is available. See ADR-004 and verification index.

### Consolidation instruction — 2026-12-13
Owner authorized consolidation of ORAX and installer-finalization source into main. Preserve the original public workspace introduction and overview diagram, modifying only the assistant block and explanatory branding. Source consolidation is distinct from release signing, publishing stable release metadata, deploying to organizations, activating plugins or certifying live acceptance. Verify the actual merge commits and CI status before updating those statuses; retain earlier evidence.
