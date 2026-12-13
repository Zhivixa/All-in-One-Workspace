# Fundamentals — how your company fits together

A short overview for every organization member, with deeper reference for managers and administrators. You do not need to learn every GitHub operation: ORAX is the primary user interface. Think of a company as a home for its products, projects and information.

![Organization, product, Project and repository relationships](assets/company-relationships.svg)

## 1. Building blocks

| Concept | What it means | Example |
| --- | --- | --- |
| Organization | The company's GitHub boundary, membership and access. Owns native repositories and Projects. | A device company |
| Product | A logical company catalog record for a deliverable, not a native GitHub object. | Smart device or business application |
| Project | Native GitHub planning and tracking collection. | Device release, shared development, support queue |
| Repository | Home for files, source, documents, drawings and related work; may be code-free. | Hardware design, shared platform, support |
| Issue | Single task, bug, ticket, epic or other work record in its home repository. | Fix connection bug |
| Project item | Membership of an issue or PR in a Project, or a local draft. | Issue #42 on a release board |
| View | Board, table or roadmap presenting Project items. | My tasks, product status, roadmap |

A company can have many products; each can have many Projects and repositories. Projects and repositories can be shared across products. An issue stays in one home repository but can appear in several Projects. A Project does not own a repository. Catalog associations, repository-to-Project links and item membership are separate; none automatically grants permission or imports work. Draft items need conversion to issues for the normal lifecycle.

## 2. Four management layers

| Layer | What it provides | GitHub-native building blocks |
| --- | --- | --- |
| Organization | Company structure, products, teams and ownership | Organization, repositories, company catalog |
| Workflow | How work moves from start to completion | Business rules, labels, approved Project status projection |
| Work management | Tasks, bugs, tickets, epics, releases and documents | Issues, forms, PRs, files, checklists |
| Monitoring | Planning, status, workloads and reports | Projects, views, authorized reports |

ORAX in ChatGPT sits above these layers as the primary guided user interface. The standard GitHub plugin performs supported operations under the user's actual access. Reviewed native Actions may perform fixed operations only after authorization is verified.

## 3. Workflows

![Example software workflow](assets/workflow-example.svg)

Each issue has one authoritative workflow and stage. Project Status is a projection only where configured and verified. Reporting Projects never become a second stage authority.

| Workflow | Typical path |
| --- | --- |
| Software Development | Backlog → To Do → In Progress → Code Review → Testing → Done |
| General Operations | To Do → In Progress → Review → Done |
| Customer Support | New → In Progress → Waiting for Customer / Waiting for Engineering (as needed) → Resolved → Closed |
| Epic Management | Proposed → Under Review → Planned → In Progress → Completed; On Hold when needed |
| Hardware Engineering | Backlog → To Do → Design → Design Review → Prototyping → Testing → Done |
| Manufacturing | Planned → Ready → In Production → Quality Control → Completed; Rework → Quality Control when needed |

These are typical paths, not every permitted transition. Review failures, reopening and evidence follow approved rules. For example, a support ticket remains open when resolved until closure requirements are satisfied.

## 4. Work items, fields and views

| Component | What is included |
| --- | --- |
| 12 logical work item types | Task, Epic, Technical Task, Research, Decision, Feature, Enhancement, Story, Bug, Release, Support Ticket, Milestone |
| 6 issue forms | General Work Item, Product Change, User Story, Bug Report, Release, Customer Support Ticket |
| 8 documented fields | Product, Severity, Affected Version, Release Version, Customer Name, Customer Email, Communication Channel, Support Level |
| 11 views | Product Roadmap, Product Plan, Product Status, Bug Tracking, Development Tasks, Development Board, Hardware Tasks, Hardware Board, Manufacturing Tasks, Manufacturing Board, Support Queue |
| 5 checklist definitions | General Completion, Development Definition of Done, Bug Fix Verification, Release Readiness, Business Operations Verification |

A type describes work, a stage describes progress, a field adds context, a view presents authorized work, and a checklist describes completion requirements. Native field/view deployment is not yet certified. Where unavailable, use an approved fallback and state it explicitly. Customer names and emails remain in restricted support data; filtered views are not access controls.

## 5. Repository roles

Start with four shared roles: company configuration, documentation, customer support and business operations. Add infrastructure, website, marketing, product planning, software, hardware and manufacturing when needed. These are eleven defined roles, not eleven mandatory repositories per company.

## 6. How the Assistant helps

A support user can ask to record a ticket. An engineer can ask to review an assigned bug. A manager can request a progress report. An administrator can ask for the next setup step. The Assistant resolves company and work item, follows rules, checks permissions and reports a verified result or explicit limitation.

**Explore next:** [User Guide — ORAX](orax.md) · [Administrator Guide](administrator-installation.md). The [technical domain model](company-domain-model.md) retains exact relationships and identity rules.
