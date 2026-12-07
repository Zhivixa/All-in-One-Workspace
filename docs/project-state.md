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
| P1-02 | Repeat full deployment | Pending live rerun confirmation | Run same Windows candidate; compare previous/current native IDs and absence of duplicate resources. |
| P1-03 | Safe reset and redeployment | Pending | Design manifest-bound plan with explicit scope, backups, dependency order, separate destructive confirmation and readback; never delete unrelated resources. Test only in disposable environment after approval. |
| P1-04 | Direct connector issue lifecycle | Verified for owner-operated software fixture | Create/update/stage/close/reopen readback passed. Run actual installed read-only audit Action next; validate additional workflows, negative cases and roles. |
| P1-05 | Native Project projection and work automation | Pending | Prove trustworthy actor, trigger delivery, least privilege, authorized Project writes, idempotency and verification. No privileged credentials before review. |
| P1-06 | Universal customizable product provisioning | Approved design; implementation acceptance pending | Verify authoritative template definition, product feature toggles and native resource creation/update without duplicating shared resources. |
| P1-07 | Assistant mobile acceptance | Pending | Exercise product/project/task lifecycle, support and reports under independent roles on actual devices; distinguish connector operations from automation fallback. |
| P1-08 | Independent company rollout | Pending | Verify existing organizations and scope, review deployment plan and approve each target before writes. |
| P2-01 | Optional multi-datacenter Portal | Deferred | Read product roadmap; detailed architecture review before implementation. |

## Current next action

Perform P1-02 live rerun and the P1-04 installed read-only audit in parallel where practical. The connector does not expose a direct workflow-dispatch operation or arbitrary shell access; an administrator can use the existing local GitHub CLI session. Then inspect actual runner job results and native registry identities. Do not mark reset or full automation verified merely because a repository exists.

## Change control

Use reviewed immutable source pins for deployment. Keep public documents generic and store environment-specific evidence privately. Do not modify production organizations while testing. Do not merge or certify the candidate merely because one deployment succeeded.
