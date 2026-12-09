# Business rules and domain invariants

Status: initial executable offline policy, aligned with the ClickUp master semantics. New role/type restrictions and completion evidence are proposed implementation rules to validate during POC, not claims about native GitHub enforcement.

## Authority and ordering

1. Company owner approves catalog, permissions and template version.
2. Master definitions establish the four management layers, six workflows, 12 logical types, eight documented fields and 11 baseline views.
3. Company catalog maps products, repositories and Projects using semantic keys. Registry binds actual native IDs. Names are discovery hints only.
4. Issue owns the canonical task record and one workflow/stage/type; Projects contain references. Workflow Projects may project canonical stage; portfolio/release reporting Projects do not modify it.
5. Standard connector operates on authorized resources. Native automation may implement a known policy; never invent access or expose elevated credentials.

## Issue lifecycle

- Read issue, current labels, state, repository role and current catalog before every write. Check target company and IDs. Never add a duplicate issue just to show it in a second Project.
- Use exactly one workflow, stage and logical type label; at most one primary product label. A shared component issue can be product-neutral and associated through the catalog. If labels conflict or native open/closed state disagrees, report drift instead of guessing.
- Select the role and workflow according to the owning repository. Preserve unrelated labels. Native issue state is open until terminal stage; support Resolved is still open. Reopen only with an explicit reason and an allowed transition.
- Apply exact transition graph in [workspace-template.json](../config/workspace-template.json); conditional stages are optional. Evidence flags are inputs to a proposed plan, not proof; Assistant must read actual evidence and verify authorization before writing.
- Follow minimum necessary access. Customer contact details live only in restricted support records. Level 2 handoff uses sanitized engineering work and preserves original ticket ownership. If support lacks access to source repo, an authorized engineering person or approved scoped process must create/link the work.
- Company reports deduplicate by issue node ID, disclose inaccessible records and avoid copying restricted information.

| Workflow | Completion evidence | Conditional stages |
|---|---|---|
| Software Development | review-and-tests | Use approved transition graph |
| General Operations | review-and-acceptance | Use approved transition graph |
| Customer Support | customer-confirmation | Waiting for Engineering: sanitized-engineering-link; Resolved: resolution-evidence; Waiting for Customer: customer-response-request |
| Epic Management | acceptance-and-child-work-review | On Hold: hold-reason |
| Hardware Engineering | design-review-and-test-evidence | Use approved transition graph |
| Manufacturing | quality-control-pass | Rework: quality-failure-evidence |

## Offline policy implementation

[Business rules JSON](../config/business-rules.json) contains proposed role/type rules and evidence keys. The offline deployment planner uses these exact rules to generate repository type labels, avoiding a separate role/type definition. [issue-policy.mjs](../tools/issue-policy.mjs) validates scope consistency, canonical labels, state, graph and evidence flags and returns a non-executable proposal. It never authenticates a caller, fetches GitHub, or writes data. No current user or actor identity is inferred from issue text. The assistant and any future Action must independently enforce live authorization and verify evidence.

Run as administrator/developer from the package root: `node tools/test-issue-policy.mjs`. Seventeen pure-function cases passed in the authoring JavaScript runtime, not a GitHub Actions runner. Native deployment remains pending.

## Change control

Do not silently alter deployed rules. Review new restrictions against representative work and roles, publish a versioned migration and preserve existing identities and histories.

## Canonical policy and native Project reconciliation — candidate (2026-12-07)

The shared tools/canonical-policy.mjs module is used by the offline company planner, migration comparison and new-source installer generation. It produces consistent role/type/product/select-field labels and generates a read-only snapshot audit using the same policy. Snapshot audit validates classification and native state, not historical transition evidence. Legacy immutable source pins retain their original assets and audit generation. The new launchers reference the canonical-capable engine at 82862ba849d5e1bfef5542a6cd766f84b15f8259; default source pin remains the original legacy source for existing-install compatibility. A fresh new-policy installation requires an explicit reviewed newer source pin. Existing installed content cannot be silently upgraded via resume. A reviewed, versioned migration must inspect actual labels, issue usage, audit content, registry/source compatibility and reset recovery before activation; no existing labels or workflows have been changed. Metadata drift and legacy classifications are retained for review, not overwritten or deleted.

Added tools/project-projection-executor.mjs and tools/run-project-projection.mjs: administrator-operated sandbox acceptance CLI, using the existing authenticated GitHub CLI session. It reads the actual private bootstrap configuration at its current commit, verifies owner/repository/project identity and viewer write access, verifies native issue identity, project links, fields, options and membership, then previews the delta. Only explicit --apply with digest-bound interactive confirmation permits the fixed addProjectV2ItemById and updateProjectV2ItemFieldValue mutations; each operation is read back, unchanged values are skipped and ambiguous failures stop without automatic retry. No reverse writes, deletion, arbitrary GraphQL input, service credentials, or unattended Assistant execution. The CLI is limited to synthetic acceptance issues in registered disposable sandbox resources. It refuses incomplete inventory rather than assuming membership absence; concurrent writers must be stopped during acceptance because GitHub writes are not transactional or compare-and-swap. Adding a project item may introduce a new reset blocker, so record the item ID and review cleanup before any reset. This path is not yet live-tested or installed in the sandbox.

19 canonical/reconciliation regression tests passed in an adapted JavaScript harness using fetched source, actual template definitions and a mocked mutation adapter. An initial test found option display names overriding canonical field names; corrected before final passing run. CLI syntax parsed; native GraphQL permissions, schema execution and live write/readback are unverified. CI configured to run the canonical suite, original planner regression and CLI syntax check. Next: confirm native candidate CI, run read-only Project preview with the pinned source package and the local owner gh session, review the exact delta, then separately execute and rerun to verify idempotency. Subsequent privileged event routing and independent-role authorization remain required.

## Additive canonical label migration candidate — 2026-12-07

Implemented tools/additive-label-migration.mjs and tools/run-label-migration.mjs with a versioned canonical-labels-additive-v1 plan, authenticated sandbox owner and exact registry/repository identity, complete paginated label/issue inventory, canonical classification audit, preview digest and interactive apply confirmation. Only missing label definitions may be created. Existing metadata, obsolete labels, issue assignments, workflow files, source pin and installation registry are preserved. Case collisions, non-synthetic issues, invalid classifications and identity drift stop execution. The executor checks full inventory before/after the operation and refreshes the target repository before/after each creation; stop concurrent writers because GitHub operations are not transactional. Partial/ambiguous failures stop without blind retries; preserve the printed receipts, refresh the live inventory and review a new preview. No rollback by automatic deletion. A verified repeat preview must report missing=0; repeat apply should return created=0. Metadata and legacy label review remains a separate migration stage. The CLI reads installed policy/config from the current immutable bootstrap commit and uses the existing GitHub CLI session; no new credentials, GitHub App, workflow, or service is required.

12 tests passed in an adapted JavaScript harness using actual template definitions and a mocked inventory/write adapter; the harness needed a substitute for structuredClone, which is available in native Node 20+. CLI syntax parsed. Native CI includes the new suite and syntax check at candidate commit c23491e79896a5ff86b31a938aaaaecb53e607aa. Live migration not yet executed: the standard connector exposes issue label attachment, not creation of repository label definitions. Owner CLI preview and explicit apply are the next live gate. Existing installation pin remains unchanged; audit asset migration and reset compatibility still require review. No changes to the sandbox in this checkpoint.

From the reviewed candidate source directory, run `node tools/run-label-migration.mjs example-sandbox <verified-org-id> <verified-bootstrap-id>` for preview. Add `--apply` only after reviewing the plan; the CLI requests the exact digest-bound confirmation. Preserve all receipts and rerun the preview. This is a local administrator migration, not an unattended Assistant action.
