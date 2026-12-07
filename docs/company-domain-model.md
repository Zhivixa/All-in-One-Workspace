# Company domain model — Organization, Product, Project and Repository

Status: documented design baseline. Product and the company-specific associations are logical domain concepts; GitHub owns the native records. This is a generic model, not an inventory of any production organization.

## 1. Responsibilities and identity

| Entity | Nature | Ownership and responsibility | Identity |
|---|---|---|---|
| Organization | Native GitHub | Company boundary; owns repositories and organization Projects, controls teams, membership and permissions | Organization node ID; login for discovery |
| Product | Logical company entity | A commercial or internal deliverable with a lifecycle independent of individual projects and repositories | Stable company-scoped product key in catalog; mutable display name |
| Project | Native GitHub Projects V2 | Planning/tracking collection for an initiative, team, workflow or portfolio; table/board/roadmap views | Project node ID; owner plus project number for navigation |
| Repository | Native GitHub | Version-controlled code, engineering assets, documentation and repository-local Issues/PRs, builds and releases; may be code-free | Repository ID/node ID; owner/name for routing |
| Issue | Native GitHub | One actionable work record, owned by one repository at a time; task, bug, feature, epic, ticket or other classification | Issue node ID; repository plus issue number for routing |
| Pull request | Native GitHub | Proposed change in a repository; may be included in Projects and linked to issues | Pull request node ID; repository plus PR number |
| Project item | Native GitHub | Membership of an issue or PR in a project, or a project-local draft; holds project-specific metadata | Project item ID, scoped to its project |
| View | Native GitHub | Filtered, grouped or sorted presentation of project items; not an ownership or permission boundary | Project/view ID or number |
| Document/source file | Native Git content | Versioned file in a repository; may be linked to issues and projects without copying | Repository, ref/commit and path |

## 2. Cardinality and associations

```mermaid
erDiagram
  ORGANIZATION ||--o{ PRODUCT : manages
  ORGANIZATION ||--o{ PROJECT : owns
  ORGANIZATION ||--o{ REPOSITORY : owns
  PRODUCT }o--o{ PROJECT : planned_in
  PRODUCT }o--o{ REPOSITORY : implemented_by
  PROJECT }o--o{ REPOSITORY : associated_with
  REPOSITORY ||--o{ ISSUE : owns
  REPOSITORY ||--o{ PULL_REQUEST : owns
  REPOSITORY ||--o{ VERSIONED_FILE : stores
  PROJECT ||--o{ PROJECT_ITEM : contains
  ISSUE o|--o{ PROJECT_ITEM : represented_by
  PULL_REQUEST o|--o{ PROJECT_ITEM : represented_by
  PROJECT ||--o{ VIEW : presents
```

Each Project Item has exactly one content kind: Issue, Pull Request or Draft. Drafts do not yet have a repository home; convert to an issue before using the normal execution lifecycle. A project does not own its linked repositories or their issues. Product ownership and associations are managed by our catalog; they are not built-in GitHub Product objects.

| Relationship | Multiplicity | Meaning |
|---|---|---|
| Organization → Product | 1:N | Zero or more products in one company |
| Organization → Project / Repository | 1:N | Native owner of each resource; a user can belong to multiple organizations |
| Product ↔ Project | M:N | Product can have multiple initiatives; shared support/development/portfolio projects can cover multiple products |
| Product ↔ Repository | M:N | Product uses one or more repos as needed; shared libraries or infrastructure may serve multiple products |
| Project ↔ Repository | M:N | A project can draw work from many repositories; a repository can contribute to many projects |
| Repository → Issue | 1:N | Issue belongs to exactly one home repository at a time; issue transfer is an explicit operation |
| Project ↔ Issue / PR | M:N | Independent project memberships reference the same underlying work record |
| Project → View | 1:N | Multiple views of the same items, not duplicate tasks |

Distinguish three associations: (1) native repository Projects-tab linking makes a same-owner project discoverable from the repository; (2) item membership adds an issue or PR to a specific project; (3) catalog association records intended business scope. None automatically creates the others. Linking a repository does not import all issues or grant access; auto-add/import or explicit item membership is separate. Cross-organization work is excluded from the initial company design unless explicitly approved and supported.

## 3. Illustrative product

```mermaid
flowchart LR
  O["Example Company"] --> P["Product: Smart Device"]
  O --> S["Shared platform repository"]
  P --> R1["device-software repo"]
  P --> R2["device-firmware repo"]
  P --> R3["device-hardware repo"]
  P --> J1["Product release project"]
  P --> J2["Software development project"]
  P --> J3["Hardware engineering project"]
  R1 --> I1["Issue #42: connection bug"]
  R2 --> I2["Issue #18: update firmware"]
  R3 --> I3["Issue #7: enclosure revision"]
  S --> I4["Issue #9: shared API"]
  I1 --> J1
  I1 --> J2
  I2 --> J1
  I2 --> J2
  I3 --> J1
  I3 --> J3
  I4 --> J1
  I4 --> J2
```

Issue #42 exists once in device-software. Both project memberships refer to it. Updating its title, assignee or issue open/closed state updates the underlying record; project-specific status, dates or estimates may differ between memberships unless synchronized by an explicitly approved projection. Count unique issue IDs for company reporting; count project memberships only when measuring project workload. A project may have no source code at all (e.g., support or operations) and a repository may have no active project.

## 4. Architectural rules

- The company Organization is the authorization boundary in this model; use scoped repository and project permissions, not catalog links or views, to control access.
- A product is not synonymous with a project, repository or release. A release is a versioned delivery; a release planning issue/project is not the actual release.
- Keep code, component documentation and related technical issues in their owning repository. Product planning may have a separate code-free repository; shared customer support and company documentation have separate access boundaries. Do not duplicate issues or documents merely to display them in another project.
- Start with shared workflow projects when appropriate, add product-specific initiatives when justified, and optionally a company portfolio. Do not impose one repository per project or one project per repository.
- Each executable issue has one authoritative workflow and stage. Existing design uses stage labels as the initial canonical representation; Project Status is an optional projection until verified direct tools exist. Projects may have distinct metadata; never assume a single status field ID spans them.
- Use stable IDs and explicit company scope for all mutations. Store semantic keys in the catalog; discover actual deployment IDs and verify ownership/type/membership before writing. No fixed publisher IDs or name-only matching. If an ID is unavailable or ambiguous, stop and report the limitation. Reconcile mappings after renames/transfers; never silently change other organizations.
- Native issue relationships and dependency links are distinct from project membership. Use cross-repository issue references only when the caller is authorized, and do not claim a native dependency exists if only a text link was written.
- Permissions govern visibility of private repository issues in projects. A management view is not a way to conceal code; use approved aggregate reports for users without repository access.

## 5. Universal Product Template

Every product uses a single [configurable Product Template](product-template.md). Product type supplies editable defaults. Components can be enabled or disabled over time, without changing the product key or deleting existing work. Store individual product records in the private company catalog. Provision resource changes only after authorized review; reuse verified shared resources. See the [template definition](../config/product-template.json) for the desired component settings.

## 6. Official reference

- [About Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects)
- [Adding items to a project](https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-items-in-your-project/adding-items-to-your-project)
- [Adding a project to a repository](https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-your-project/adding-your-project-to-a-repository)
- [Automating Projects using Actions](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/automating-projects-using-actions)
