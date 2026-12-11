# Current project checkpoint — 2026-12-10 (US Eastern)

**Template 0.3.0 / Assistant 0.3.0 release candidate. Phase 1 finalization; not production certified.** This document is the current project handoff. Older checkpoints and historical status tables are retained as dated evidence, not instructions to repeat completed work.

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
| Access invitation and membership | NEXT | Obtain intended independent GitHub username (prefer username over email). Use fixed owner invite-user request with existing reader team, verify pending invitation and accepted membership separately. If already active, use set-team-member instead. |
| Effective permissions, revoke, team update/delete | Pending | Verify reader's actual allow/deny scope; test controlled revocation and separate empty-team lifecycle without disrupting reader tests. |
| Independent Assistant and docs | Pending | Separate account, preferably ChatGPT Free where available; own GitHub connection, private loader creation from approved source, activation, enabled/disabled modules, permitted/denied reads, viewer-scoped docs, Wiki restrictions and web/mobile. |
| Managed access upgrade and automated gateway | Pending | Review exact non-destructive managed upgrade preserving local state; ready Automation runner, separate selected-repository Access App, explicit owner activation, native preview/apply and denial/replay tests. |
| Release approval | Pending | Review residual limits, license, release signing/trust/rollback, approved stable promotion. |
| Portal | Deferred Phase 2 | Detailed design only after Phase 1; no Portal prerequisite. |

Immediate next input is the independent test account's GitHub username, or email supplied locally. Use [access administration](access-administration.md), `tools/run-workspace-access.mjs`, reviewed executable revision and typed local `invite-user` request. No invitation or permission change is authorized merely by this checkpoint.

Previous successful evidence is reusable within its stated scope; do not treat mock CI, partial recovery, cancelled runs or owner tests as equivalent to all production or independent-user acceptance. See [verification index](verification-index.md) for the exact limitations.
