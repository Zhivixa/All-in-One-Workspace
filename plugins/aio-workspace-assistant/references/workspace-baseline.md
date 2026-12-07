# workspace baseline

Template 0.2.0; proposed policy pending native validation. Four layers: organizational structure, workflow, task management, monitoring/reporting. One Organization per company. Required shared repository roles: company-config, documentation, customer-support, business-operations. Optional roles: infrastructure, website, marketing, product-planning, software, hardware, manufacturing. Product catalog uses stable keys and many-to-many repository and project associations. Six workflow profiles and optional reporting profile; no second stage authority in reporting.

## Workflow graph
Labels: workflow:<key>, stage:<lowercase-hyphen-slug>, type:<lowercase-hyphen-slug>, optionally product:<key>. One of each canonical category except optional product. Terminal stage closes issue; reopening requires reason.

### software
Initial: Backlog; terminal: Done; completion evidence: review-and-tests.
- Backlog -> To Do
- To Do -> In Progress
- In Progress -> Code Review
- Code Review -> Testing, In Progress
- Testing -> Done, In Progress
- Done -> In Progress

### operations
Initial: To Do; terminal: Done; completion evidence: review-and-acceptance.
- To Do -> In Progress
- In Progress -> Review
- Review -> Done, In Progress
- Done -> In Progress

### support
Initial: New; terminal: Closed; completion evidence: customer-confirmation plus resolution-evidence.
- New -> In Progress
- In Progress -> Waiting for Customer, Waiting for Engineering, Resolved
- Waiting for Customer -> In Progress
- Waiting for Engineering -> In Progress, Resolved
- Resolved -> Closed, In Progress
- Closed -> In Progress

### epic
Initial: Proposed; terminal: Completed; completion evidence: acceptance-and-child-work-review.
- Proposed -> Under Review
- Under Review -> Planned, Proposed
- Planned -> In Progress, On Hold
- In Progress -> On Hold, Completed
- On Hold -> Planned, In Progress
- Completed -> In Progress

### hardware
Initial: Backlog; terminal: Done; completion evidence: design-review-and-test-evidence.
- Backlog -> To Do
- To Do -> Design
- Design -> Design Review
- Design Review -> Design, Prototyping
- Prototyping -> Testing, Design
- Testing -> Done, Design, Prototyping
- Done -> Design

### manufacturing
Initial: Planned; terminal: Completed; completion evidence: quality-control-pass.
- Planned -> Ready
- Ready -> In Production
- In Production -> Quality Control
- Quality Control -> Rework, Completed
- Rework -> Quality Control
- Completed -> Quality Control

Conditional evidence: support Waiting for Customer = customer-response-request, Waiting for Engineering = sanitized-engineering-link, Resolved = resolution-evidence; epic On Hold = hold-reason; manufacturing Rework = quality-failure-evidence. Evidence flags alone are not proof.

## Repository role and type policy
| Role | Workflows | Allowed logical types |
|---|---|---|
| company-config | None | None |
| documentation | operations | Task, Research, Decision, Technical Task |
| customer-support | support | Support Ticket |
| business-operations | operations | Task, Research, Decision, Milestone, Epic, Feature, Enhancement |
| infrastructure | operations, software | Task, Research, Decision, Technical Task, Feature, Enhancement, Story, Bug, Release, Epic, Milestone |
| website | operations, software | Task, Research, Decision, Technical Task, Feature, Enhancement, Story, Bug, Release, Epic, Milestone |
| marketing | operations | Task, Research, Decision, Feature, Enhancement, Milestone |
| product-planning | epic, operations | Task, Epic, Milestone, Release, Feature, Enhancement, Story, Research, Decision, Technical Task |
| software | software | Task, Technical Task, Research, Decision, Feature, Enhancement, Story, Bug, Release, Milestone |
| hardware | hardware | Task, Technical Task, Research, Decision, Feature, Enhancement, Story, Bug, Release, Milestone |
| manufacturing | manufacturing | Task, Technical Task, Research, Decision, Bug, Feature, Enhancement, Release, Milestone |

## Work forms
General Work Item: Task, Epic, Technical Task, Research, Decision (objective, context, acceptance criteria). Product Change: Feature/Enhancement (problem, proposed change, acceptance, impact). User Story: Story (As a/I want/So that, acceptance, dependencies). Bug Report: Bug (summary, reproduce, expected, actual, verification). Release: version, scope, readiness, rollback. Customer Support Ticket: product, minimal customer reference, channel, issue description, assessment. Milestone needs no template; native repository milestone differs from planning issue.

## Fields and views
Eight documented fields: Product (company catalog); Severity (Critical, Major, Minor, Cosmetic); Affected Version; Release Version; Customer Name; Customer Email; Communication Channel (Email, Website, SMS, WhatsApp, Messenger, Telegram, Other); Support Level (Unclassified, Level 1 — Support, Level 2 — Engineering). Customer identity stays in restricted support issue bodies. Native fields are not assumed; categorical labels are initial fallback, text fields in structured issue body. Never silently claim native custom field updates.
11 views: Product Roadmap, Product Plan, Product Status, Bug Tracking, Development Tasks, Development Board, Hardware Tasks, Hardware Board, Manufacturing Tasks, Manufacturing Board, Support Queue. Use authorized data and native view only when available. Five checklist drafts: General Completion, Development Definition of Done, Bug Fix Verification, Release Readiness, Business Operations Verification.
