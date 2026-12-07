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

Shared engine and both launchers implement read-only reset/redeploy planning with 14 additional scope/argument regression cases defined. The reset apply path is destructive and remains unverified against live GitHub. No reset was executed. The installed audit run remained queued at the last check; the operator reported a failure email, but no matching failed job or log had yet been retrieved. Do not assume the audit failed without matching the exact run.
