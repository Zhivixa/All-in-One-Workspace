# GitHub Actions design and operation routing

Status: proposed action contracts; no privileged workflows activated. GitHub REST/GraphQL already support many project operations; the gap is the standard ChatGPT connector's exposed tools, not necessarily the GitHub API itself. Actions cannot make an unsupported API operation possible; such cases remain UI-only or unsupported.

## Routing

```mermaid
flowchart TD
  U["User request"] --> R["Resolve scope and business rules"]
  R --> C{"Direct standard tool available?"}
  C -- Yes --> D["Use standard connector"]
  C -- No --> N{"Built-in GitHub automation sufficient?"}
  N -- Yes --> B["Use native project workflow"]
  N -- No --> A{"Fixed approved Action available?"}
  A -- Yes --> W["Authorized Action: REST or GraphQL"]
  A -- No --> F["Native UI or report limitation"]
  D --> V["Verify outcome"]
  B --> V
  W --> V
  V --> O["Report success, failure or pending"]
```

## Operation catalog

- **discover-company** — Discover organization/repositories and read catalog; route: direct; standard connector. Verify org and repository identity; do not assume catalog access.
- **search-work** — Search and read issues/PRs; route: direct; standard connector. Deduplicate using native identity; disclose missing scope.
- **create-issue** — Create issue using approved form semantics; route: direct; standard connector. Check duplicates, role/type/workflow, fields and destination.
- **update-issue** — Edit issue fields, assignees, comments, labels; route: direct; standard connector. Preserve unrelated labels and data; read back.
- **transition-issue** — Move canonical workflow stage and close/reopen; route: direct; standard connector + policy. Read current state, validate transition/evidence, preserve other labels, verify.
- **manage-docs** — Read/edit repository documents; route: direct; standard connector. Preserve files and history; scoped change.
- **manage-pr** — Create/review/merge PR; route: direct; standard connector. Observe repository rules and review requirements.
- **read-build** — Read runs, jobs, logs and artifacts; route: direct; standard connector. Do not disclose secrets.
- **rerun-build** — Rerun supported failed jobs; route: direct; standard connector. Do not bypass deployment approvals.
- **add-project-item** — Add existing issue to approved Project; route: action-candidate; native auto-add first; fixed GraphQL fallback. Resolve issue/project IDs and membership; no duplicate.
- **project-status** — Project Status projection from canonical label; route: action-candidate; native project automation first; fixed GraphQL fallback. Verify event actor and allowlisted project/field/option; no reverse writes.
- **project-field** — Set approved project-specific field; route: action-candidate; fixed GraphQL or REST. Verify type, IDs, actor and allowed value; no arbitrary field writes.
- **project-report** — Read project data for authorized reports; route: action-candidate; fixed GraphQL or REST read. Do not publish restricted data; verify viewer scope.
- **project-provision** — Create project, fields, views and links; route: admin-candidate; native template/UI then supported API. Dry run and explicit approval; UI fallback for unsupported settings.
- **repo-provision** — Create repository from template or approved assets; route: admin-candidate; native template/UI then REST. Never adopt by name alone; private default.
- **company-validate** — Validate target structure and drift; route: action-candidate; fixed read-only inventory and offline planner. No writes; paginate, verify scope and completeness.
- **release-publish** — Create software release; route: admin-candidate; existing approved release workflow or REST. Approval, verified build/tag/version and rollback.
- **native-relations** — Manage native sub-issues/dependencies; route: action-candidate; fixed supported REST/GraphQL. Verify same company and access; textual references are not equivalent.
- **support-escalation** — Link or create sanitized engineering issue; route: direct-partial; standard connector; native relation optional. Never elevate support into restricted code repo; handoff to authorized engineer.
- **unsupported-api** — Operation unavailable in GitHub API and native automation; route: ui-only; native UI or explicit limitation. No generic shell/API bridge or claimed completion.

[Machine-readable operation catalog](../config/operation-catalog.json) is the capability baseline; discover available tools on every supported ChatGPT client instead of assuming all installations expose the same tools.

## Action contracts — implementation order

| Action | Trigger candidate | Allowed operation | Required controls | Output |
|---|---|---|---|---|
| Validate company package | Admin manual dispatch / review | Offline configuration and policy tests | No secret; contents read only | Test report |
| Inventory and plan | Admin manual dispatch | Paginated read-only approved org resources | Verify owner ID, permission and coverage | Private inventory and dry-run report |
| Project membership | Native auto-add first, otherwise approved issue event | Add existing issue to allowlisted Project via addProjectV2ItemById | Verify actor provenance and source repo, dedup membership, no arbitrary query | Correlated result |
| Project stage projection | Verified issue event or admin reconciliation | updateProjectV2ItemFieldValue using project/item/field/option IDs | Canonical stage, live membership, no reverse update, serialize/re-read | Verified projection or failure |
| Project field update | Approved narrowly scoped request | Fixed allowed field mutation | Caller authorized on target, validate type/value, deny unresolved actor | Readback |
| Provision company | Admin-only reviewed dispatch | Create missing approved resources, not delete or auto-adopt | Approved plan/version, least privilege, idempotence and explicit collision review | New identity registry and report |
| Management report | Authorized read request or approved schedule | Read and aggregate scoped data | No broad data exposure, dedup IDs | Private authorized report |
| Release | Existing release pipeline or authorized dispatch | Create approved release | Build/tag evidence, approval and rollback policy | Release URL |

## Security gates before any write Action

- Use native project automation when sufficient. Verify actual plugin-triggered event actor and delivery. Do not rely on comment/body text for caller authentication. GITHUB_TOKEN recursion restrictions may prevent triggering another workflow; test the actual path.
- Organization Projects may require a GitHub App installation token with Projects permissions, provisioned once by an administrator; no end-user token or extra MCP. Restrict secrets to protected execution paths. No user-supplied GraphQL, shell commands, arbitrary URLs or unreviewed script execution.
- Separate admin provisioning from normal issue processing. Verify target ownership, repository membership, field/option mapping, expected prior state and approval. Deny cross-org requests and untrusted actor attribution. No elevated access for ordinary support users.
- Validate idempotence, duplicate events, concurrency, stale updates, retries, partial failures, credential scope and readback. When verification is unavailable, report pending/unverified. Do not publish private data in logs or artifacts visible to unauthorized users.
- The first implementation may use native UI for administrator dispatch because the standard connector does not currently expose general workflow dispatch. No external service or runtime server is required.

Official references: [GitHub Projects API](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects), [GraphQL Projects](https://docs.github.com/en/graphql/reference/projects), [Automating Projects using Actions](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/automating-projects-using-actions), [Workflow triggering](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow).

## Implemented read-only Phase 1 planning components

The product CLI and registry binding planner generate proposals, the label migration planner compares legacy generated names with authoritative business policy, the Project projection planner maps canonical issue state to receipt field/option identities, and the work-item report aggregates authorized snapshots. All are offline and return no permission grant or mutation receipt. Native Project GraphQL membership/readback, label migration execution and privileged provisioning still require live verification, reviewed actor authorization and explicit approval. See the [candidate Assistant operation contracts](../plugins/aio-workspace-assistant/references/phase1-operations.md).

## Canonical policy and native Project reconciliation — candidate (2026-12-07)

The shared tools/canonical-policy.mjs module is used by the offline company planner, migration comparison and new-source installer generation. It produces consistent role/type/product/select-field labels and generates a read-only snapshot audit using the same policy. Snapshot audit validates classification and native state, not historical transition evidence. Legacy immutable source pins retain their original assets and audit generation. The new launchers reference the canonical-capable engine at 82862ba849d5e1bfef5542a6cd766f84b15f8259; default source pin remains the original legacy source for existing-install compatibility. A fresh new-policy installation requires an explicit reviewed newer source pin. Existing installed content cannot be silently upgraded via resume. A reviewed, versioned migration must inspect actual labels, issue usage, audit content, registry/source compatibility and reset recovery before activation; no existing labels or workflows have been changed. Metadata drift and legacy classifications are retained for review, not overwritten or deleted.

Added tools/project-projection-executor.mjs and tools/run-project-projection.mjs: administrator-operated sandbox acceptance CLI, using the existing authenticated GitHub CLI session. It reads the actual private bootstrap configuration at its current commit, verifies owner/repository/project identity and viewer write access, verifies native issue identity, project links, fields, options and membership, then previews the delta. Only explicit --apply with digest-bound interactive confirmation permits the fixed addProjectV2ItemById and updateProjectV2ItemFieldValue mutations; each operation is read back, unchanged values are skipped and ambiguous failures stop without automatic retry. No reverse writes, deletion, arbitrary GraphQL input, service credentials, or unattended Assistant execution. The CLI is limited to synthetic acceptance issues in registered disposable sandbox resources. It refuses incomplete inventory rather than assuming membership absence; concurrent writers must be stopped during acceptance because GitHub writes are not transactional or compare-and-swap. Adding a project item may introduce a new reset blocker, so record the item ID and review cleanup before any reset. This path is not yet live-tested or installed in the sandbox.

19 canonical/reconciliation regression tests passed in an adapted JavaScript harness using fetched source, actual template definitions and a mocked mutation adapter. An initial test found option display names overriding canonical field names; corrected before final passing run. CLI syntax parsed; native GraphQL permissions, schema execution and live write/readback are unverified. CI configured to run the canonical suite, original planner regression and CLI syntax check. Next: confirm native candidate CI, run read-only Project preview with the pinned source package and the local owner gh session, review the exact delta, then separately execute and rerun to verify idempotency. Subsequent privileged event routing and independent-role authorization remain required.

### Operator Project preview

From a reviewed checkout of the candidate source (not the legacy installed bootstrap):

```powershell
node tools/run-project-projection.mjs example-sandbox <verified-org-id> <verified-bootstrap-id> sample-software software 1
```

The command defaults to read-only. Only after acceptance review and with no concurrent writers, rerun with `--apply` and enter the exact digest-bound confirmation. Keep the operation receipt and run the same preview again to verify no delta. This is a local Administrator test, not a mobile Assistant capability. No general-purpose privileged command bridge is introduced.

### Native CI and stale-run checkpoint

[Run 47921017177](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47921017177), source commit `82862ba849d5e1bfef5542a6cd766f84b15f8259`, completed successfully on Windows, Ubuntu and macOS, including the 19 canonical/reconciliation checks, canonical company planner regression and GraphQL CLI syntax. This is the pinned source package for the local Project preview; it does not prove live GraphQL execution. Subsequent launcher-only push run 47921160744 was cancelled with no jobs returned; a preceding launcher push run was not yet terminal at inspection. The original sandbox audit 47900257069 remains queued, fresh audit succeeded, and the main installation registry blob is unchanged. GitHub's official troubleshooting guidance recommends Support for stuck/out-of-sync runs after normal and force cancellation. Disabling or recreating workflow definitions does not reliably clear old runs; deleting the whole organization is not required. Preserve evidence and do not delete records just to bypass the active-run guard. No live sandbox write, deletion, migration or credential change occurred in this batch.

### Windows operator preview — authenticated download alternative

If multiline console paste executes commands out of order, or an unauthenticated archive download returns Not Found, use a single PowerShell script block. The following retrieves the four verified module paths from the exact candidate commit through the existing authenticated GitHub CLI session, without requiring Git or a ZIP archive. Replace the three target values with the reviewed sandbox identities. This is a read-only preview, not a live acceptance result.

```powershell
& { $ErrorActionPreference = 'Stop'; $sha = '82862ba849d5e1bfef5542a6cd766f84b15f8259'; $dir = Join-Path ([IO.Path]::GetTempPath()) ('aio-project-' + [guid]::NewGuid().ToString('N')); New-Item -ItemType Directory -Path $dir | Out-Null; foreach ($f in @('run-project-projection.mjs','project-projection-plan.mjs','project-projection-executor.mjs','canonical-policy.mjs')) { $b = & gh api --hostname github.com --method GET "repos/Zhivixa/All-in-One-Workspace/contents/tools/${f}?ref=$sha" --jq '.content'; if ($LASTEXITCODE -ne 0 -or -not $b) { throw "Download failed: $f" }; [IO.File]::WriteAllBytes((Join-Path $dir $f),[Convert]::FromBase64String(($b -join ''))) }; & node (Join-Path $dir 'run-project-projection.mjs') 'example-sandbox' '<verified-org-id>' '<verified-bootstrap-id>' 'sample-software' 'software' '1'; if ($LASTEXITCODE -ne 0) { throw 'Project preview stopped; inspect the error.' } }
```

The operator's initial archive-based attempt failed before Node could load the script; the output showed null path variables and module not found. All four pinned module paths were independently verified via the repository connector. The replacement command has not yet been executed by the Windows operator. Do not mark GraphQL preview or apply accepted from this download correction.

## Additive canonical label migration candidate — 2026-12-07

Implemented tools/additive-label-migration.mjs and tools/run-label-migration.mjs with a versioned canonical-labels-additive-v1 plan, authenticated sandbox owner and exact registry/repository identity, complete paginated label/issue inventory, canonical classification audit, preview digest and interactive apply confirmation. Only missing label definitions may be created. Existing metadata, obsolete labels, issue assignments, workflow files, source pin and installation registry are preserved. Case collisions, non-synthetic issues, invalid classifications and identity drift stop execution. The executor checks full inventory before/after the operation and refreshes the target repository before/after each creation; stop concurrent writers because GitHub operations are not transactional. Partial/ambiguous failures stop without blind retries; preserve the printed receipts, refresh the live inventory and review a new preview. No rollback by automatic deletion. A verified repeat preview must report missing=0; repeat apply should return created=0. Metadata and legacy label review remains a separate migration stage. The CLI reads installed policy/config from the current immutable bootstrap commit and uses the existing GitHub CLI session; no new credentials, GitHub App, workflow, or service is required.

12 tests passed in an adapted JavaScript harness using actual template definitions and a mocked inventory/write adapter; the harness needed a substitute for structuredClone, which is available in native Node 20+. CLI syntax parsed. Native CI includes the new suite and syntax check at candidate commit c23491e79896a5ff86b31a938aaaaecb53e607aa. Live migration not yet executed: the standard connector exposes issue label attachment, not creation of repository label definitions. Owner CLI preview and explicit apply are the next live gate. Existing installation pin remains unchanged; audit asset migration and reset compatibility still require review. No changes to the sandbox in this checkpoint.

From the reviewed candidate source directory, run `node tools/run-label-migration.mjs example-sandbox <verified-org-id> <verified-bootstrap-id>` for preview. Add `--apply` only after reviewing the plan; the CLI requests the exact digest-bound confirmation. Preserve all receipts and rerun the preview. This is a local administrator migration, not an unattended Assistant action.

## Reversible canonical audit upgrade candidate — 2026-12-07

Added `tools/audit-upgrade.mjs`, `tools/run-audit-upgrade.mjs`, and `tools/test-audit-upgrade.mjs`. The CLI is limited to the original registered disposable sandbox installation and verifies owner, private repository identities, original pinned config definitions, complete label/issue inventory, exact legacy/canonical workflow bytes, branch head and active Actions state. It requires completed additive label migration (missing=0) and valid synthetic issue classification. Unknown workflow contents block all changes. Active runs block replacement of the affected repository only; eligible others may be upgraded after explicit digest-bound review. The CLI replaces only the known audit file, verifies commit parent, changed file and new bytes, rechecks target inventory on each write and full inventory at boundaries; ambiguous failures stop without retry. Stop other writers during execution; GitHub is not transactional. No audit trigger, permission or secret changes; audits remain read-only and manually dispatched. `--restore-legacy` explicitly restores exact original audit bytes, subject to the same checks, to preserve compatibility with the original pinned install/reset checks. Restoring is not permission to bypass active-run, project-item or other reset guards. Labels are not removed or rewritten, and installation registry/pin is not changed.

All 13 regression tests passed in an adapted JavaScript harness with mocked API mutations; CLI syntax parsed. Independently compared the actual installed audit files in all nine sandbox sample repositories to the exact generated legacy bytes: 9/9 match. Candidate CI includes the new suite at `a80df155bebc233aacdfc77e62195cef1e8443c6`; native outcome pending at time of implementation. Operator reports label migration still running; no terminal receipt yet. No live audit changes, concurrent sandbox writes, credential changes or destructive actions were performed. The expected eight eligible/one blocked case is conditional on fresh live preview after migration completion, not confirmed live eligibility. Automatic event-triggered Project synchronization remains a separate implementation gate.

Run `node tools/run-audit-upgrade.mjs example-sandbox <org-id> <bootstrap-id>` from a pinned candidate checkout after label migration verification. Review the eligible/blocked list. Explicit `--apply` requires a fresh digest confirmation; `--restore-legacy` previews restoration and may be combined with `--apply` only after review. Do not proceed with legacy reset while changed audit bytes, active runs or nonempty Projects remain.
