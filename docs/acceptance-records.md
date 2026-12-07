# Acceptance records

Use one record per test or test group. Include date, scope, source revision, environment classification, procedure, expected/actual results, evidence, limitations, and next action. Keep environment-specific IDs and private links in the private deployment registry or operator test log; do not publish them here.

| ID | Date | Scope | Result | Evidence and limitations |
| --- | --- | --- | --- | --- |
| AC-000 | 2026-12-07 | Cross-platform offline installer checks | Verified | [CI run](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47886460846), commit 523caf81f21347574e1f420533566d4cf6ec3609. 36 tests and launcher syntax checks on Windows, Ubuntu, macOS. Not a live Unix installation. |
| AC-001 | 2026-12-07 | Initial Windows full deployment | Verified | Candidate launcher pin 57aab6085f7ed33c9ee9e7e090a381500a48249b; source pin c1b57956db1480dfbcfd033e6fd06316d710d810. Installer receipts: 10 private repositories, 4 teams, 8 Projects. Repository inventory independently matched; team/Project evidence from registry. Bootstrap validation succeeded. |
| AC-002 | 2026-12-07 | Repeat deployment | Verified resource idempotency | Operator PowerShell output confirms completed full rerun, 10 repositories, 4 teams, 8 Projects. Independent repository inventory and identical registry blob confirm unchanged resource IDs and no duplicate repositories. Team/Project identity evidence is registry and installer readback, not a separate API inventory. Receipt commits and workflow dispatch can recur; not a zero-write claim. |
| AC-003 | 2026-12-07 | Direct connector issue lifecycle | Verified within scope | Owner-connected account, fictional software task fixture in private disposable organization. Created with canonical labels, updated description and traversed Backlog → To Do → In Progress → Code Review → Testing → Done/closed → In Progress/reopened → Code Review → Testing → Done/closed. Every mutation returned expected state; final independent fetch confirmed closed with workflow, terminal stage, task type and product labels. No real review/release implied. Native Project projection, automated policy enforcement, role-specific access and actual mobile Assistant are unverified. |
| AC-004 | 2026-12-07 | Installed read-only work-item audit | Dispatched; runner pending | Operator successfully dispatched installed audit workflow for AC-003; connector confirms queued run. Inspect actual job result and test negative case separately. Private evidence retained in the disposable organization. |
| AC-005 | Pending | Reset and redeployment | Pending | Require separately reviewed scope, backup/recovery and destructive confirmation; never target unrelated resources. |

## Follow-up launcher-pin CI

[Run 47887428250](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47887428250) completed with overall failure: Windows and Ubuntu jobs passed all applicable checks, while macOS was cancelled. No macOS code failure is established by a cancelled job. The earlier all-platform CI pass remains historical evidence; final pinned macOS CI and live Unix installation acceptance are not certified.

See [project state](project-state.md) for continuation gates.

## Reset/redeploy implementation candidate

Shared engine and both launchers implement read-only reset/redeploy planning with 14 additional scope/argument regression cases defined. The reset apply path is destructive and remains unverified against live GitHub. No reset was executed. The installed audit run remained queued with no jobs returned. The failure email was independently matched to [installer CI run 47900894714](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47900894714) on a documentation commit: startup_failure, zero jobs, cause not established. It is not an audit result.

## Reset candidate policy checks and CI trigger correction — 2026-12-07

All 33 checked-in deployment/source/reset policy cases passed using the fetched engine source and checked-in template assets in an adapted JavaScript harness (Node imports and fixture reader substituted; no live GitHub calls and no filesystem or native Node execution exercised). This includes 14 reset/redeploy regression cases. Native CI of the candidate remains unverified. Workflow push paths now cover installer, configuration, examples, starters, tools, release metadata and the workflow itself; documentation-only pushes no longer trigger these tests. Superseded runs in the same ref can be cancelled. This reduces unnecessary runs but does not diagnose or resolve GitHub startup failures. Next acceptance action is a read-only reset preview via the pinned launcher. No deletion or scope changes occurred.

## AC-005a — Windows live reset preview (2026-12-07)

The operator executed the pinned candidate with `-Reset` and without `-Apply` in the authorized disposable organization. The PowerShell output listed exactly nine managed sample repositories, eight Projects and four teams; the organization and company-config were explicitly preserved. It reported `PLAN ONLY: no resources changed.` Five blockers were detected: an active Actions run in the sample software repository and membership in each of the four managed teams. Independent connector readback of the previously dispatched audit showed queued, with no jobs returned. Team member identities are not exposed by the available connector and remain unverified. Preview and blocker detection passed; destructive reset and redeploy remain untested. Next: inspect member identities through administrator CLI, resolve or review the audit run, preserve evidence, repeat preview, and obtain separate destructive authorization. Do not weaken or bypass guards. No resources deleted or memberships changed.

## AC-005b — membership review and owner-only reset candidate

Operator CLI output showed a single identical account in each of the four managed teams. A new explicit `--allow-owner-only-teams` option permits deletion of a managed sandbox team only if its sole member is the verified authenticated organization owner (matching native ID and login); default behavior still blocks nonempty teams. The plan includes member identities and owner identity in the digest; final deletion rechecks owner and membership. Other safeguards, including active Actions blocking, remain. Seven pure membership checks passed in an adapted harness; full native candidate CI and live preview are pending. Previous [CI run 47903762152](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47903762152) succeeded on Windows, Ubuntu and macOS for the reset candidate before the owner-only change. The work-item audit still reported queued with no jobs. No memberships or resources changed.

## AC-005c — owner-only live preview (2026-12-07)

Windows operator output at launcher pin `cc9083b464605899b7878227630c28ef7ea42565` verified the explicit owner-only membership policy. All four managed team memberships were included after authenticated native identity checks; the reset plan identified nine repositories, eight Projects and four teams, preserved company-config and the organization, and reported no resource changes. The only remaining reported blocker was the active software repository Actions run. Independent connector readback confirmed the work-item audit remained queued, with no jobs returned. The candidate CI run 47904697932 was cancelled; no native pass for this revision is established by that run. Destructive reset, redeployment and actual audit execution remain pending. No resource or membership was modified.
