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
