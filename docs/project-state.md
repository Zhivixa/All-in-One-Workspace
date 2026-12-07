# Project state and resumption guide

Last reviewed: 2026-12-07
Current delivery phase: Phase 1 — Native GitHub and AI Assistant
Current release: Template 0.2.0 / Assistant 0.1.3 preview
Active development branch: installer-finalization
Release status: not production-certified

## How to resume work

1. Fetch this document from the active branch; verify branch head and read linked sources before making changes. Do not assume historical chat state is current.
2. Read [Product roadmap](product-roadmap.md) for approved phase scope and [Delivery plan](delivery-plan.md) for acceptance gates. Portal is Phase 2, not a Phase 1 dependency.
3. Review [Installer README](../installer/README.md), [Administrator Guide](administrator-installation.md), [Business rules](business-rules.md), [Action contracts](action-design.md), [User guide](user-guideline.md) and the [acceptance record](acceptance-records.md). Consult source code and approved decisions when implementation details matter.
4. In the authorized disposable organization, fetch the private deployment registry and live resource inventory. Compare identities, source revision and evidence. Never adopt resources by name alone. Never publish private registry data, customer details, credentials or private company plans.
5. Continue the first unfinished gate below. Record changes, evidence, blockers and the exact next action in this document and the acceptance record. Preserve historical evidence and distinguish verified results from proposed work.

## Status vocabulary

Approved = agreed requirement; Implemented = source exists; Verified = explicit test evidence exists for the stated scope; Pending = not verified or incomplete; Deferred = intentionally outside the current critical path. A successful unit test is not production acceptance.

## Phase 1 continuation queue

| ID | Work | State | Acceptance / next action |
| --- | --- | --- | --- |
| P1-01 | Shared installer and launchers | Verified (initial Windows deployment; offline cross-platform CI) | Keep current pinned source for resume. Linux/macOS live tests deferred. |
| P1-02 | Repeat full deployment | Verified resource idempotency on Windows | Operator rerun completed with 10 repositories, 4 teams, 8 Projects; registry blob and all IDs unchanged. Repeat writes/dispatches are not claimed to be zero. |
| P1-03 | Safe reset and redeployment | Live read-only preview verified; destructive acceptance pending | Manifest-bound candidate implemented. 33 deployment/source/reset policy cases passed in an adapted JavaScript harness; native CI pending. Windows read-only reset preview identified 9 sample repositories, 8 Projects and 4 teams and reported no changes. Operator membership listing showed only the same account in all four teams. The explicit owner-only option passed live Windows preview: all four owner-only teams were included, with native identity displayed. One active audit run remains the sole reported blocker. Preserve audit evidence; resolve the run and repeat the read-only preview before any destructive approval. Never delete unrelated resources. |
| P1-04 | Direct connector issue lifecycle | Verified for owner-operated software fixture and positive runner audit | Create/update/stage/close/reopen and actual read-only audit passed. Validate additional workflows, negative runner cases and independent roles. |
| P1-05 | Native Project projection and work automation | Pending | Prove trustworthy actor, trigger delivery, least privilege, authorized Project writes, idempotency and verification. No privileged credentials before review. |
| P1-06 | Universal customizable product provisioning | Offline planner implemented and tested in adapted JS harness | 17 product lifecycle cases passed; native Node CI, catalog persistence, explicit resource selection and live provisioning/authorization remain pending. |
| P1-07 | Assistant mobile acceptance | Pending | Exercise product/project/task lifecycle, support and reports under independent roles on actual devices; distinguish connector operations from automation fallback. |
| P1-08 | Independent company rollout | Pending | Verify existing organizations and scope, review deployment plan and approve each target before writes. |
| P2-01 | Optional multi-datacenter Portal | Deferred | Read product roadmap; detailed architecture review before implementation. |

## Current next action

P1-02 passed resource-idempotency acceptance. The operator dispatched the P1-04 installed read-only audit; runner result pending. Reset preview completed without resource changes. Membership inspection completed. Next review queued audit and run read-only preview using the explicit owner-only option; do not cancel the audit merely to bypass safeguards. Do not use Apply until blockers and backup requirements have been reviewed. The connector does not expose a direct workflow-dispatch operation or arbitrary shell access; an administrator can use the existing local GitHub CLI session. Then inspect actual runner job results and native registry identities. Do not mark reset or full automation verified merely because a repository exists.

## Change control

Use reviewed immutable source pins for deployment. Keep public documents generic and store environment-specific evidence privately. Do not modify production organizations while testing. Do not merge or certify the candidate merely because one deployment succeeded.

Reset/redeploy candidate is integrated into the shared engine and both launchers. The next reset test must be a read-only preview; actual deletion requires separate operator confirmation after review. Audit run was still queued when checked. Do not claim success from an email notification or a dispatch receipt alone.

### Current checkpoint — owner-only reset preview

Operator output on 2026-12-07 verifies the owner-only preview at launcher pin `cc9083b464605899b7878227630c28ef7ea42565`: 9 sample repositories, 8 Projects and 4 teams identified, organization and bootstrap preserved, four owner-only memberships displayed, one active Actions blocker, and `PLAN ONLY: no resources changed.` The audit remains queued with no jobs; cancellation, if independently approved to unblock the disposable reset, is not audit success. The corresponding candidate CI run was cancelled; do not certify it from the previous candidate's successful CI. Next: resolve or explicitly cancel the stuck audit, preserve evidence, rerun preview, then review destructive execution separately.

## Audit workflow cancellation inconsistency — 2026-12-07

Operator CLI reported `Cannot cancel a workflow run that is completed`, but a subsequent status query reported `queued` with empty conclusion. Independent connector readback also returned queued, null conclusion and zero jobs. This is consistent with a potentially stuck or out-of-sync run, not evidence of completed execution. See [GitHub workflow troubleshooting](https://docs.github.com/en/actions/how-tos/troubleshoot-workflows#canceling-workflows). Next: the authorized operator may attempt the official force-cancel endpoint once for the exact disposable audit run, then independently verify terminal status and repeat read-only reset preview. If the inconsistency persists, escalate to GitHub Support. Preserve evidence; do not bypass the active-run guard, delete the run record, or mark audit acceptance passed. No destructive reset or production changes were performed.

## Force-cancellation result — 2026-12-07

The operator attempted the official force-cancel endpoint for the disposable audit run. GitHub returned HTTP 409, `Cannot cancel a workflow run that has not been queued yet.` Normal cancellation previously reported that the run was completed, while both operator status query and independent connector readback continue to report queued with no conclusion and no jobs. The exact cause is not established. Treat destructive reset/redeploy as blocked by inconsistent external run state; do not bypass the active-run guard or repeat cancellation blindly. Preserve the evidence and escalate to GitHub Support. Continue independent non-destructive Phase 1 work (Assistant operation coverage, product provisioning design and reporting) while the reset gate is blocked. The actual audit runner acceptance remains pending; no production resources or memberships changed.

## Actions incident correlation and operational recovery gate — 2026-12-07

GitHub Status reported disruption to Actions workflow queueing/execution on 2026-12-07 at 19:29 UTC, mitigated by 19:58 UTC and resolved at 20:09 UTC (https://www.githubstatus.com/). This overlaps the observed sandbox cancellation and queue-state problems but does not establish the root cause of the specific stuck run. Independent readback confirms multiple successful company-config validation runs and successful three-platform installer CI; the installed work-item audit still has no jobs. The audit is a normal read-only work-item policy check, not a reset workflow. The actual installed inline audit logic was exercised in an adapted JavaScript harness with live fixture data and mocked CLI response: valid closed fixture passed; incorrect native state, missing workflow label and duplicate stage were rejected. Runner startup, real CLI/token permissions and actual workflow execution are still unverified. Before operational acceptance, run one fresh read-only audit in the same repository and one company-config validation control, inspect terminal conclusions and real job logs, and escalate the inconsistent original run to Support. Do not bypass reset guards. Require explicit operation receipts, bounded observation of queued requests, reconciliation before retrying mutations and idempotency for privileged automation; these are requirements, not implemented features. Keep routine direct connector operations independent of Actions where supported. No live workflow dispatch or destructive operation performed by the assistant.

## Fresh Actions recovery tests — 2026-12-07

The operator dispatched both read-only recovery controls. Independent connector job readback verified completed/success for the fresh company-config validation (all seven substantive/setup steps and cleanup successful, including offline planner, issue policy, repository provisioner, context and fictional dry-run), and the fresh software repository work-item audit (runner setup, real label/state audit and completion successful). The fresh audit run has terminal success; the original audit run still reports queued with no conclusion and no jobs, despite failed normal and force cancellation. This demonstrates recovery of the tested workflows, including the same audit in the same repository, but does not establish root cause or guarantee future availability. Keep destructive reset blocked while the original active-run record persists; escalate that run to GitHub Support. Do not remove the safety guard or delete the run merely to clear the blocker. Continue independent Phase 1 acceptance, including negative audit cases, roles and privileged automation, without calling offline provisioning tests proof of live privileged provisioning. No live mutation of Sandbox resources by the assistant in this checkpoint.

## Next independent Phase 1 work — 2026-12-07

The product lifecycle planner and 17 regression tests are implemented on the candidate branch and connected to candidate CI. Next complete an offline CLI entry point and a reviewed binding/authorization path for product delta planning; then connect the Assistant and validate actual persistence and native resources in Sandbox. A source review found a policy mismatch: the installer desiredLabels uses form-template matching, while the authoritative business rules/planner uses roleAllowedTypes and additional field labels. This can omit allowed types and admit disallowed ones (e.g. software Milestone versus Epic). Correct this with an explicit compatibility/migration plan for existing pinned installations; do not silently change the existing reset expected assets or certify audit as full business-policy enforcement. The reset gate remains blocked by the original stale run; fresh read-only Actions succeeded. No privileged credentials or production writes.
