# Release candidate readiness — generation 2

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
