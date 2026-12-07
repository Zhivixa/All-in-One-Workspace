# Template as Code — v0.2.0

Status: offline planning package, not a deployed company template. No external service, custom MCP, credentials, or automatic apply.

| Artifact | Responsibility |
|---|---|
| [Master](../config/workspace-template.json) | Six workflows, 12 logical issue types, eight documented fields, 11 views, six issue forms, five checklists |
| [Blueprint](../config/company-blueprint.json) | Eleven repository roles, four team profiles (three user groups and administrators), six workflow Project profiles and one reporting profile, privacy policy |
| [Universal Product Template](../config/product-template.json) | One editable component model for software, hardware, hybrid and service products; design only, live integration pending |
| [Company catalog](../examples/company.example.json) | Fictional two-product example with shared code and multiple Projects |
| [Inventory](../examples/inventory.example.json) | Explicitly incomplete fictional inventory |
| [Registry](../examples/registry.example.json) | Company-scoped semantic keys and native resource IDs |
| [Planner](../tools/planner.mjs) | Pure offline validation, collision checks, desired-state plan and role-specific labels derived from business rules |
| [CLI](../tools/plan.mjs) / [tests](../tools/test-planner.mjs) | Optional administrator/developer tooling; no end-user CLI needed |
| [Example plan](../examples/plan.example.json) | Dry-run result; incomplete inventory means no proposed creation |

```mermaid
flowchart TD
  M["Versioned master"] --> P["Offline planner"]
  B["Company blueprint"] --> P
  C["Company catalog"] --> P
  I["Supplied inventory"] --> P
  R["Target registry"] --> P
  P --> O["Reviewable plan"]
  O --> A["Owner review and live recheck"]
  A --> G["Future native UI or approved Actions"]
  G --> V["Independent verification"]
  V --> R
```

## Repository roles

- **company-config** — Company catalog and deployment registry. Required baseline.
- **documentation** — Company guides and approved documents. Required baseline.
- **customer-support** — Restricted internal customer tickets. Required baseline.
- **business-operations** — General business work. Required baseline.
- **infrastructure** — Infrastructure source, runbooks and work. Optional.
- **website** — Website source and work. Optional.
- **marketing** — Marketing documents and work. Optional.
- **product-planning** — Product requirements, epics and release planning. Optional.
- **software** — Software or firmware source and related issues. Optional.
- **hardware** — Hardware design and related issues. Optional.
- **manufacturing** — Manufacturing instructions and quality work. Optional.

All initial resources are private. Roles specify proposed least-privilege access; no automatic grants or member invitations. Company-config writes are restricted to approved administrators. Split operations and support team access if responsibilities differ. Managers are not automatically granted source repository access. Support contact fields stay in restricted ticket bodies.

## Workflow and reporting Project separation

A workflow Project manages one workflow profile; its repository associations must support that workflow. A reporting Project (company portfolio or product release initiative) may aggregate multiple workflows and repositories, but does not own or change their canonical stage. Stage labels remain authoritative; any Project Status field is a projection requiring validation. Catalog associations do not automatically add Issues to Projects. One Issue is counted once at company level, even when visible in multiple Projects. Restricted support and company configuration repositories are excluded from broad reporting Projects; publish authorized aggregate summaries separately.

Native Project fields, option IDs, view filters and settings remain desired semantics, not verified deployment. The registry currently binds repository, Project and team identities only; field/option and item bindings are a later live-API phase.

The planner consumes [business-rules.json](../config/business-rules.json) as the single source for permitted issue types per repository role. Generated labels must match that policy. It refuses incompatible rules.

## Dry-run usage

Run from the package root using Node.js 20+ (administrator/developer only, no dependencies):

```sh
node tools/test-planner.mjs
node tools/plan.mjs examples/company.example.json examples/inventory.example.json examples/registry.example.json
```

Use a separately verified inventory from the target Organization with stable IDs, owner ID, visibility and name/title. Mark complete only after checking all pages and scope. IDs in examples are fictional, not deployment IDs. The planner does not authenticate inventory. No apply switch exists.

| Decision | Meaning |
|---|---|
| NOT_VERIFIED | Incomplete inventory; absence cannot be inferred |
| PROPOSE_CREATE | Absent from supplied complete inventory; owner approval and live recheck required |
| BLOCKED | Scope, binding, visibility or name collision |
| BOUND_REVIEW | ID matched; settings still need verification |
| REVIEW_DRIFT | Bound object name/title differs; preserve ID, no rename |
| REVIEW_ORPHAN | Registry entry no longer desired; no deletion |

## Verification and next phase

Twenty-one pure-function checks passed in the authoring JavaScript runtime against fictional inventory. The Node.js entry point has not yet been executed in a runner. Native resource creation, GitHub Free compatibility, live inventory, event provenance and permissions remain pending. No privileged workflow is activated. Next: disposable organization POC and narrowly scoped administrator-only native Actions after security gates. The standard GitHub plugin remains the only mandatory end-user integration.
