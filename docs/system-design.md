# System design and ClickUp mapping

Status: design baseline; detailed implementation choices below are proposals to validate within ADR-001.

## Four management layers

| Layer | GitHub equivalent |
|---|---|
| Organizational Structure | Organizations, teams, repositories, product catalog and cross-repository Projects |
| Workflow Management | Six logical workflow profiles; canonical stage plus optional Project Status projection |
| Task Management | Issues, types, forms, assignees, labels, fields, relationships and checklists |
| Monitoring & Reporting | Project table/board/roadmap, Insights and authorized issue reports |

## Organization and product hierarchy

See [Company domain model](company-domain-model.md) for ownership, cardinalities, product/project/repository associations, identity and security rules, and [Company template deployment](company-template-deployment.md) for native template composition and provisioning.

One company = one Organization. Zhivixa publishes the reusable generic source; each adopting organization is an independent deployment. Products are business entities, not GitHub-native folders. Maintain a catalog mapping product keys to one optional product management repository, component repositories and Projects. A product may have multiple projects; a repository may contribute to several projects. Start with six shared workflow Projects and optionally a portfolio; add product-specific Projects only for scale or distinct teams. Do not create empty components or a repository for each planning project by default.

```mermaid
flowchart TD
  O["Company Organization"] --> C["Common repositories"]
  O --> P["Product catalog"]
  O --> D["Documentation"]
  O --> B["Business operations"]
  C --> S["Central customer support"]
  C --> I["Infrastructure / website / marketing"]
  P --> R["Product management repository"]
  P --> E["Component repositories as needed"]
  E --> SW["Software / firmware"]
  E --> HW["Hardware"]
  E --> M["Manufacturing"]
  O --> J["Organization Projects"]
  R -. "Issues" .-> J
  E -. "Issues" .-> J
  S -. "Tickets" .-> J
  B -. "Issues" .-> J
```

## Mapping

| ClickUp | GitHub |
|---|---|
| Workspace / Space | Portfolio of Organizations / company Organization |
| Common folder | Shared repos, created as needed |
| Products / product folder | Product catalog / product and component repos |
| Epics list | Product management repo + Epic Management Project |
| Software / Hardware / Manufacturing list | Component repo + matching workflow Project |
| Customer Tickets | Private central customer-support repo + support Project |
| Business Operations | Business operations repo + operations Project |
| Website / Marketing / Infrastructure | Shared repo; operations workflow, software for code-heavy website |
| Task / subtask | Issue / native sub-issue if supported |
| Task Type | Native issue type when supported; type label fallback |
| Task Template | Issue Form or Markdown template |
| Checklist Template | Reusable Markdown task-list sections |
| Linked tasks / dependencies | Native relation when supported, explicit issue reference otherwise (not native dependency) |
| Status Template | Workflow profile + Project template + labels |
| Custom Field | Issue/Project field if supported; label or structured Markdown fallback |
| View / Dashboard | Project view / Insights / authorized report |
| Document Center | Private documentation repository; technical docs beside code |
| Attachments | Issue attachments, repository assets or Git LFS |
| All-in-One Workspace | Versioned definitions, repository starters, Project settings and deployment instructions |
| AI Assistant | Skills-only All-in-One Workspace Assistant |
| Automation | Native Project workflows and GitHub Actions |

## Six workflows

- **Software Development:** Backlog → To Do → In Progress → Code Review → Testing → Done
- **General Operations:** To Do → In Progress → Review → Done
- **Customer Support:** New → In Progress → Waiting for Customer → Waiting for Engineering → Resolved → Closed
- **Epic Management:** Proposed → Under Review → Planned → In Progress → On Hold → Completed
- **Hardware Engineering:** Backlog → To Do → Design → Design Review → Prototyping → Testing → Done
- **Manufacturing:** Planned → Ready → In Production → Quality Control → Rework → Completed

Waiting, On Hold and Rework are conditional; waiting states are alternatives, not a mandatory sequence. Failed review/test returns to the appropriate active stage. Rework returns to Quality Control. Close only with evidence. Support Resolved remains open until confirmation and Closed. Reopen existing issues with a reason. [Machine-readable stage and transition baseline](../config/workspace-template.json) contains proposed transition edges, to validate before enforcement.

## Types and templates

- Task: general-work-item
- Epic: general-work-item
- Technical Task: general-work-item
- Research: general-work-item
- Decision: general-work-item
- Feature: product-change
- Enhancement: product-change
- Story: user-story
- Bug: bug-report
- Release: release
- Support Ticket: customer-support-ticket
- Milestone: native milestone or planning issue; no template required

Native Milestone is repository-scoped and is not an issue type; a planning issue can represent a cross-repo milestone when needed. A Release planning issue is distinct from an actual software Release. Use native types where available; never assume feature parity or plan eligibility.

Five checklist templates: General Completion; Development Definition of Done; Bug Fix Verification; Release Readiness; Business Operations Verification. Starter text is newly proposed for GitHub, not a verbatim extraction from ClickUp native checklist definitions.

## Eight documented fields

| Field | Type | Logical scope / options |
|---|---|---|
| Product | select | company |
| Severity | select | product; Critical, Major, Minor, Cosmetic |
| Affected Version | text | product |
| Release Version | text | product |
| Customer Name | text | support |
| Customer Email | email | support |
| Communication Channel | select | support; Email, Website, SMS, WhatsApp, Messenger, Telegram, Other |
| Support Level | select | support; Unclassified, Level 1 — Support, Level 2 — Engineering |

Preserve Product, Severity, Affected Version, Release Version, Customer Name, Customer Email, Communication Channel and Support Level semantics. Customer identity stays in restricted support records, not company-wide fields or engineering copies. All eight are optional in the ClickUp baseline. Native priority/assignee/dates may differ on GitHub; use explicit labels or Project fields as needed. Initial canonical categorical values: issue labels, including one workflow and one stage label, until native field writes are available and verified. Text data stays in structured issue body; sensitive data must not be exposed by public or broadly shared reports. A Project field is a projection, not another independent source of status.

## Eleven views

| View | Logical project | Layout | Scope/filter |
|---|---|---|---|
| Product Roadmap | portfolio | roadmap | Epic, Milestone |
| Product Plan | portfolio | table | Epic, Feature, Enhancement, Release, Milestone |
| Product Status | portfolio | board | Product work |
| Bug Tracking | software | table | Bug |
| Development Tasks | software | table | Software |
| Development Board | software | board | Software |
| Hardware Tasks | hardware | table | Hardware |
| Hardware Board | hardware | board | Hardware |
| Manufacturing Tasks | manufacturing | table | Manufacturing |
| Manufacturing Board | manufacturing | board | Manufacturing |
| Support Queue | support | table | Support Ticket |

Portfolio views depend on authorized cross-repo data and verified status projections. Group Product Plan by type, component and support boards by stage, Roadmap by product/repository as supported. Default views, filter syntax and field parity need live validation.

## Customer support

One private customer-support repository per company, split only if permission or privacy boundaries require it. Level 1 resolves directly. Level 2 searches for an existing engineering issue and links it or creates a sanitized issue; support retains ownership. Engineering completion does not automatically close the support ticket. This is internal ticketing; external per-customer access, email-to-ticket and SLA are not native equivalents. Do not expose customer contact details to engineering or unauthorized managers.

## Source baseline

Read from ClickUp Management & Onboarding Guide v3.3 and Administrator Guide sections Custom Fields, Workflow & Status, Views and Template Management. Source has 22 saved templates (1 Space, 1 Folder, 3 Lists, 6 Tasks, 6 Statuses, 5 Checklists); GitHub package adapts those categories instead of claiming identical native objects. The documented eight fields are the baseline, not a claim that the live archived Space has exactly eight field definitions. Preserve original 128 Assistant examples as a semantic regression source; translate to GitHub rather than copying ClickUp-specific tool calls.
