# Release candidate readiness — generation 2

> Current status: [2026-12-10 checkpoint](current-checkpoint.md) and [verification index](verification-index.md). Historical status statements below remain dated evidence; follow the latest verified continuation queue. See [continuity rules](maintenance-and-evidence.md).

**Template 0.3.0 / Assistant 0.3.0. Source finalization, not production certification.** The published main preview (0.2.0 / 0.1.3) remains unchanged. The previous pilot and its historical acceptance records are retained in Git history and [acceptance records](acceptance-records.md).

| Scope | Evidence / disposition |
| --- | --- |
| Configuration-only architecture, allocation, canonical policies and signed-update logic | Candidate implementation; regression coverage |
| Standard/Enhanced secrets and runner routing | [CI 48106832072](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/48106832072): Windows, Ubuntu and macOS passed |
| 16 modules, 40 skills, profiles and repository-driven distribution | [CI 48120304925](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/48120304925): all three OS passed at prior revision aca3fbd4bcbfc4d8b8a6393cb47d3bf8d31ac67a |
| Explicit owner pilot and live readback | New source and targeted regression; live acceptance pending |
| Fresh generation 2 Free-plan installation | Deferred; existing pilot must be reconciled/cleaned by owner |
| Dedicated Automation / CI/CD VMs | Optional; not installed or live tested |
| Owner native provisioning and registered issue lifecycle | Candidate code; fresh live acceptance pending |
| Gateway, scheduled sync, signed stable updates/rollback | Candidate only; not certified on current generation |
| Independent user roles, mobile/device distribution, native view filters | Deferred, not certified |
| Stable publication and licensing | Not performed; no approved signed stable update envelope |

The fastest usable evaluation path is [Hosted/manual setup](quick-start.md), with both Apps deferred. Do not repeat legacy tests that already passed. After the environment is ready, execute a single fresh install and focused live acceptance: two private system repos, empty registry, one Product/Project request, one registered Issue and verified native state; then optional automation and role-specific tests. Record actual evidence and partial outcomes. No repeated sandbox purge merely to test unchanged code. A queued provider job is not a failure or success. No production data, credentials or private sandbox identifiers belong in the public source.

Release handoff: source branch installer-finalization and its immutable reviewed commit; a separate signed stable release is required before automatic production updates. No unsupported capability is promoted by the source finalization.


Repository-driven distribution: see [protocol 1](repository-driven-assistant.md). Local approved Assistant policy and dynamic catalog are separate from native permissions. No Marketplace or automatic installed-package rewrite; package distribution and live mobile acceptance remain pending.

The [Production acceptance handoff](production-acceptance.md) defines the single owner run and independent reader verification. The new non-Sandbox path is local, explicit owner pilot only; privileged automation/automatic updates are still Sandbox-restricted. Do not claim production readiness before actual receipts and release authorization.

## Finalization scope and distribution checkpoint

Feature freeze: reuse historical acceptance evidence; no repeated legacy lifecycle, migration, reset or deployment tests. Latest source CI [48416408656](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/48416408656) passed on all three OS at 892796319b46286b467db5cd201d5ba831809323. Current-generation minimal system deployment and installed Assistant repository snapshot were read back; 16 modules, 39 routed skills plus one compatibility router (40 total), no missing indexed skill files, protocol 1 manifest and policy binding. The private owner pilot plugin was upgraded through Plugin Creator from 0.1.4 to 0.3.0, same identity, personal/private, both manifests verified, single loader byte-for-byte equal to deployed bootstrap. No user manual ZIP step; internal packaging only. This verifies owner-account package update and repository retrieval, not fresh independent-account creation, device activation or Free-plan compatibility. See [repository-driven Assistant](repository-driven-assistant.md). Remaining delta: core owner smoke, one documentation/public Wiki and restricted reader test, actual independent Assistant activation and permitted/denied operation, scoped release/license review. Optional automation/updates/CI-CD stay disabled or preview until accepted. Phase 2 Portal never blocks Phase 1.

## Access administration — finalization scope extension

Owner approved adding user, team and permission management to Phase 1 before independent-reader acceptance. The existing core System Administration and Security Permissions skills now route 13 fixed operations through an identity-bound REST engine; the owner CLI and isolated, disabled-by-default Actions candidate are bundled into the installer. No new user-facing plugin, custom MCP server, default team creation or ordinary-user credentials. The local route supports email invitations, empty-team deletion, and non-owner removal; the selected-scope automation route accepts username requests and excludes these higher-impact/private-data operations. No protected config grants, non-owner Assistant writes, owner promotions or administrator repository grants. Native effective access and inherited access are distinguished. The optional access App must be separate from the provisioning/sync identities, private, selected-repository scoped, explicitly activated in Standard Sandbox mode with a ready runner and other privileged automation paused. Enhanced and production automation are not certified.

Candidate source `46d5e6d0e71ca07fef342d8ac5518377dcce6313`; [CI 48696225214](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/48696225214). Source regressions verify typed schema, fixed plan/digest, protected targets, membership and grants/revocation, invitation receipt, native approval, immutable PR/blob, expiry and App policy; live execution remains pending. Continue with one disposable reader team and the existing independent reader account, grant read-only Assistant, internal Document Center and registered software repository access, then verify denied config/product-planning access and native/ChatGPT reader behavior. Test authorized lifecycle, revocation and native audit without exposing private journals. The original Sandbox remains on its previously installed candidate; this source change does not automatically deploy, activate or grant any access. No repeat of completed Phase 1 structural tests. Full release promotion remains owner-approved.
