# All-in-One Workspace Installer

Start with the single command in the [Administrator Installation Guide](../docs/administrator-installation.md#automated-installation-recommended). ChatGPT is not required. Windows uses PowerShell 5.1+ with winget or official checksum-verified MSI fallback; Bash uses a supported local package manager. Both use the same Node.js 20+ engine and GitHub CLI.

| File | Purpose |
| --- | --- |
| [install.ps1](install.ps1) | Windows launcher |
| [install.sh](install.sh) | Unix launcher |
| [bootstrap.mjs](bootstrap.mjs) | Shared bootstrap and sample deployment engine |
| [test-bootstrap.mjs](test-bootstrap.mjs) | 17 bootstrap policy checks |
| [test-deployment.mjs](test-deployment.mjs) | 42 deployment, source/schema and reset-plan checks |

## Preview scope

The interactive installer requests GitHub CLI authorization for repo, workflow, organization administration and Projects. It uses the administrator's local session, never copies its token to Actions or ChatGPT, verifies the organization ID, blocks the publisher organization, and asks for confirmation. If an existing bootstrap is found, confirm its native ID. The pinned sample company definition proposes 10 repositories (including company-config), four teams and eight Projects. Names are isolated with the aio-poc- prefix except company-config. The installer creates private repositories and Projects, installs role assets, issue forms, checklists and canonical labels, creates role teams, configures repository grants, creates Project fields/status options, links repositories, creates named view layouts, and installs a manual read-only work-item audit Action in each sample repository. The original validation and privileged provisioning workflow starters are installed in company-config; no privileged credentials are enabled. The private config/deployment/installation-state.json stores incremental receipts. Use the same reviewed source version and explicit repository ID to resume. Unbound collisions, identity changes and unexpected files stop the installer. After partial creation without a saved receipt, reconcile the actual ID manually before retrying; do not delete or adopt automatically.

The installer can set organization base permission to none only when unrelated repositories are absent. It does not invite members or grant organization ownership. Project-specific access, native view filters/grouping, organization-wide issue types, workflow enforcement and cross-repository privileged Actions remain pending. The local CLI authorization is not a new capability of the standard ChatGPT connector. No admin token or App key is placed in workflows. Guarded disposable-only reset/redeploy candidate is implemented; live acceptance and production certification remain pending. Test actual runner results and role access before operational use.

## Advanced usage

No options starts the interactive sample deployment. For explicit bootstrap-only plan/apply, provide the organization and native ID, optionally source commit, prefix, resume repository ID, apply and validation. Add `-Deploy` (PowerShell) or `--deploy` (Bash) without apply for a full read-only preflight. The candidate engine checks template references, required starter assets, supported field/layout types, live Projects mutation availability, target identity and resource collisions before any deployment writes. Add apply only after reviewing that plan. Never run simultaneous installers.

Run local tests from this directory: `node test-bootstrap.mjs` and `node test-deployment.mjs`. The 17 bootstrap checks previously passed in the authoring runtime using a stand-in hash; the deployment suite now includes 19 cases, including validation of actual checked-in template assets. The candidate CI workflow exercises both suites on Windows, Ubuntu and macOS. Review actual CI conclusions; do not infer success from the workflow definition. These checks do not verify prerequisite installation (including MSI), actual REST/GraphQL mutations or installed Actions execution. Keep the preview status until independently verified.

References: [GitHub Projects API](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects), [GitHub GraphQL Projects schema](https://docs.github.com/en/graphql/reference/projects), [Repository provisioning](../docs/repository-provisioning.md).

## Finalization candidate

The `installer-finalization` branch is a review and test candidate. Both candidate launchers pin the same reviewed engine commit (`7d0ab0eaf802b6642d33adaada041128e77a8636`); the default pinned template source remains unchanged for resume compatibility. The published main-branch launchers remain unchanged until acceptance. To exercise the candidate without creating resources, download and review this branch's `bootstrap.mjs` and run it with `node bootstrap.mjs --organization <sandbox-login> --organization-id <verified-id> --resume-repository-id <verified-bootstrap-id> --deploy` using a locally authorized GitHub CLI session. Omit the resume option only if the bootstrap repository does not exist. No `--apply` or `--run-validation` is needed for the preflight. The existing source pin must remain unchanged for an existing bootstrap. This is an API read-only test, not proof of successful deployment.

## Platform acceptance policy

| Platform | Launcher | End-to-end acceptance |
| --- | --- | --- |
| Windows | PowerShell 5.1+ | Primary; initial administrator-operated deployment passed |
| Linux (including Ubuntu) | Bash | Candidate maintained; live test deferred |
| macOS | Bash | Candidate maintained; live test deferred |

Shared engine and CI checks are supplementary; they do not establish operating-system installation, package manager, browser authorization, or live deployment compatibility. A Windows-only accepted release may proceed after the Windows sandbox deployment, readback and repeat/resume gates pass; Linux/macOS must retain explicit unverified status until independently tested. Reset/redeployment and other outstanding release gates are tracked separately. Use the [pinned candidate commands](../docs/administrator-installation.md#automated-installation-recommended) and record actual outcomes before certifying a platform.

The [candidate CI run](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47886460846) succeeded on all three runners (Windows, Ubuntu, macOS) at commit `523caf81f21347574e1f420533566d4cf6ec3609`: Node syntax, 17 bootstrap and 19 deployment/source checks, and platform-specific launcher syntax passed. The subsequently synchronized launcher pins are tracked by [run 47887428250](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47887428250), which completed with overall failure: Windows and Ubuntu passed, while macOS was cancelled. No macOS code failure is established; final pinned macOS validation remains pending. These are offline checks, not live installation certification.

## Windows initial deployment acceptance — 2026-12-07

The administrator successfully ran the pinned Windows candidate in a disposable organization with an existing bootstrap repository. Local prerequisite detection, browser authorization, target identity confirmation, bootstrap resume and initial full deployment completed. Installer readback and the private installation registry recorded 10 private repositories (including the bootstrap), four teams and eight Projects. An independent connector inventory matched all ten repository IDs and private visibility; team and Project receipts, field names, repository links and named view layouts were read from the registry. The bootstrap validation workflow completed successfully again. Direct independent team/Project API checks, actual work-item audit execution, view filters/grouping, Project collaborator access, separate-role tests, repeated full-deployment idempotency, reset/redeployment and elevated operations remain unverified. Linux/macOS end-to-end acceptance is deferred. This is a successful initial Windows deployment, not a production release certification. Do not publish private installation receipts or credentials.

## Repeat deployment acceptance — 2026-12-07

The administrator completed a second full Windows deployment using the same pinned candidate and existing bootstrap. The installer reported 10 repositories, four teams and eight Projects. Independent repository inventory matched the original private resources; the installation registry blob and every recorded resource ID remained unchanged. Resource idempotency passed. This does not mean no receipt commits, permission requests or validation workflow dispatches occurred. The installed read-only audit was dispatched successfully and its actual runner result remained pending at the time of this record. Reset and broader role/automation acceptance remain pending.

## Reset and redeploy — candidate, not live-certified

Both launchers at commit `61f0b5b1fd2ee6e861c0f267e3ac83f316dcab8b` use the shared reset-capable engine. `-Reset` / `--reset` and `-Redeploy` / `--redeploy` are mutually exclusive and read-only unless `-Apply` / `--apply` is supplied. No deletion occurs on preview. These modes require an existing verified bootstrap ID, an organization ending in `-sandbox`, the `aio-poc-` prefix, a complete matching registry and no unrelated repositories, teams or Projects. The organization and company-config remain intact. Reset is blocked by changed repository content, non-fixture issues, issue comments, additional branches/tags/releases, active Actions, team members, or nonempty Projects. Use a separate administrator-reviewed external backup if needed; the local JSONL journal contains inventory and receipts only and is not a full restore mechanism. Actual apply requests explicit digest-bound confirmation and deletion authorization; partial failure stops for manual reconciliation. Redeploy creates fresh sample resources with new IDs using the same pinned template. No destructive test is authorized by this documentation. Do not use apply before read-only preflight and review of actual test results.

### Reset preview acceptance checkpoint

All 33 deployment/source/reset policy cases passed in an adapted JavaScript harness using fetched source and actual template assets. Native Node CI, live preview and destructive apply remain unverified. The earlier documentation-triggered CI startup failure ran zero jobs; trigger filters now exclude documentation-only commits. The next operator step is to run the pinned Windows launcher with explicit target IDs and `-Reset`, without `-Apply`. Review every blocker; an active audit run must complete or be reviewed before any reset. Preserve test evidence before deletion. The local journal is not a full backup.

### Explicit owner-only team policy

At launcher commit `cc9083b464605899b7878227630c28ef7ea42565`, `-AllowOwnerOnlyTeams` / `--allow-owner-only-teams` is supported only with reset/redeploy. Default still blocks nonempty teams. The explicit option permits a sole verified authenticated organization owner only (both ID and login), includes the membership in the plan digest, and rechecks before deletion. Teams with additional members remain blocked; active Actions and all other protections remain unchanged. Use only in read-only preview until candidate CI and live checks are reviewed. No change to actual memberships is performed by preview. Previous three-platform CI passed before this option was added.
