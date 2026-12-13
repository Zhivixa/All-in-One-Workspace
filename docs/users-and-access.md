# User experience, architecture layers and access

## Three user groups

| Role | Primary experience | Native GitHub fallback | Excluded unless authorized |
|---|---|---|---|
| Technical / engineering | ChatGPT Assistant or native GitHub; work items, code, review, build logs, releases | Repositories, Issues, PRs, Projects, Actions | Organization administration, unrelated customer records |
| Management | ChatGPT reports, portfolio, roadmap, progress, decisions and planning | Projects, Insights, management repositories, published reports | Source code write, deployment, restricted customer details |
| Business / support / staff | ChatGPT guided ticket entry, task updates, documentation and simple reports | Issue Forms, support queue, company documentation, assigned work | Engineering code and CI/CD secrets, organization administration |

All three groups use their own ChatGPT and GitHub accounts. No extra per-user token, command-line tool or Git knowledge is required for ordinary supported work. Availability of a private skills plugin and standard connector on each device/plan must be tested, not assumed.

## Logical layers and trust boundaries

```mermaid
flowchart TD
  T["Technical / engineering"] --> U["ChatGPT web / desktop / mobile"]
  M["Management"] --> U
  B["Business / support / staff"] --> U
  U --> A["All-in-One Workspace Assistant: skills and business rules"]
  A --> G["Standard GitHub plugin: authenticated supported tools"]
  G --> N["GitHub native operations: issues / files / PRs"]
  G --> E["Allowed GitHub event"]
  E --> V["Native Actions: fixed operations + authorization checks"]
  V --> Q["GitHub REST / GraphQL API"]
  N --> H["GitHub Organization resources"]
  Q --> H
  H --> P["Projects / reports / docs / code / tickets / releases"]
  H -. "Verified result via supported tools" .-> U
  T -. "Native GitHub UI" .-> H
  M -. "Authorized Projects / reports" .-> H
  B -. "Authorized forms / docs / tickets" .-> H
  Z["Organization administrator: initial configuration and secrets"] --> V
  Z --> H
```

| Layer | Engineering | Management | Business/support | Administrator |
|---|---|---|---|---|
| User interaction | ChatGPT + native GitHub | ChatGPT + Projects | ChatGPT + Forms/Docs | Both |
| Assistant skills | Engineering commands | Planning/reporting commands | Ticketing/document commands | Setup/validation commands |
| Standard GitHub plugin | Own granted rights | Own granted rights | Own granted rights | Own granted rights |
| Actions execution | Authorized requests only | Authorized requests only | Authorized requests only | Configure/approve |
| REST/GraphQL implementation | Not normally visible | Not normally visible | Not normally visible | Maintain when necessary |
| GitHub resources | Assigned repos/Projects | Authorized portfolio and reports | Assigned support/operations/docs | Scoped administrative rights |

Assistant skills guide behavior but are not a security boundary. The connector's actual authorization and GitHub repository/project roles enforce access. Automation must enforce caller identity and operation scope independently, especially if it uses an installation token. Do not rely on the assistant's assertion of the user's identity.

## Permission design

| Resource | Engineering | Management | Business/support |
|---|---|---|---|
| Engineering repositories | Write as needed | Read only if source visibility permitted | No access by default |
| Product planning repository | Write/Triage as needed | Write or Triage | Read when necessary |
| Portfolio / workflow projects | Scoped read/write | Scoped read/write | Scoped read to applicable project only |
| Private support repository | No access unless required | Read if authorized | Triage or Write as needed |
| Company documentation | Read/Write by responsibility | Read/Write by responsibility | Read; selected editors Write |
| Business operations | Scoped access | Write/Triage | Triage/Write as needed |
| Build/release/deployment | Scoped authorized maintainers | Approved summaries | No access |
| Automation credentials and org settings | No default access | No default access | No access |

Triage permits issue management without code write but does not hide readable source. A private repository's Project items are visible only to users who can access that repository. A filtered view is not a permission boundary. If managers must not see code, publish approved aggregate summaries in a separate management repository instead of granting source access. Support customer identity must stay in a private repo; issue links may not confer access. Admin is a privileged responsibility, not a fourth ordinary user group.

## Example journeys

- Engineer: “Move the verified bug to Testing; preserve its details.” Assistant resolves org/repo/issue identity, checks stage and evidence, updates authorized stage and verifies the result.
- Manager: “Show delayed milestones and blocked work across my products.” Assistant reads authorized issue/Project data, deduplicates by issue ID, reports missing coverage and links evidence.
- Support: “Update the existing customer ticket, record the response, link the existing engineering bug and put it in Waiting for Engineering.” Assistant preserves ticket ownership and avoids leaking personal information.

## References

- [Repository roles](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization)
- [Project access](https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-your-project/managing-access-to-your-projects)

## Administrator-only setup and ordinary-user access

Company administrators own installation, configuration, credentials, permissions and maintenance. Every ordinary user (engineering, management, business/support) uses their own ChatGPT account, installs or receives All-in-One Workspace Assistant, and connects the standard GitHub plugin using normal GitHub sign-in/authorization. Users must have the appropriate company membership and resource permissions. No user is required to create, paste, copy, store, configure or renew a personal API token, App private key, installation token, Actions secret, custom MCP connection, CLI or OpenAI API key. Normal connector authorization or organization approval may still be required.

A company-specific administrator-controlled private automation repository is the default production ownership boundary. The public distribution repository is not a shared cross-company credential store and must not host company credentials. Each company owns its dedicated GitHub App installation (when required), scoped permissions and protected Actions credentials. Short-lived installation tokens are minted inside the approved workflow and never returned to users or Assistant. Administrators maintain/rotate credentials and review permissions as needed; initial setup does not guarantee credentials never expire.

The direct connector uses the effective permissions of its actual connected identity. Actions using an App identity must independently verify trustworthy request provenance, caller authorization, allowed operation, target organization/resource IDs and current state. Organization membership alone is not authorization for elevated actions. If connector events cannot reliably identify the initiating user or no approved trigger exists, deny privileged execution and use administrator/native UI fallback. Ordinary users must not be asked to configure credentials as a workaround. Routine end-to-end chat-only operation is an acceptance requirement, not a currently proven capability.

See [Administrator installation and user onboarding](administrator-installation.md).

## User, team and access administration

Use the core System Administration module's [fixed owner access administration route](access-administration.md) for organization invitations, team lifecycle, membership, registered repository grants/revocation and effective permission audits. No extra ordinary-user credential or separate plugin. A separate disabled-by-default native owner-approved Actions access gateway candidate is included; automated chat execution is not yet live-verified; preserve the protected configuration and read-only Assistant boundaries.
