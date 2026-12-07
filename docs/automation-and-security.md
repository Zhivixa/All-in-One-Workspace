# Native Actions, GraphQL and security

## Routing contract

```mermaid
flowchart TD
  R["User request"] --> I["Resolve organization, repository, issue and permission"]
  I --> C{"Standard connector supports operation?"}
  C -- Yes --> D["Execute direct authorized tool"]
  C -- No --> N{"Approved native automation available?"}
  N -- No --> F["Explain limitation and link to native UI"]
  N -- Yes --> E["Submit narrowly scoped supported event"]
  E --> A{"Identity, scope, state and policy verified?"}
  A -- No --> X["Reject / require administrator review"]
  A -- Yes --> W["Fixed REST / GraphQL operation"]
  D --> V["Read back and verify"]
  W --> V
  V --> S["Report success, failure or pending with links"]
```

For normal issue changes, use direct tools first. Initial design: one canonical workflow label and one stage label per issue. For a stage transition, read latest labels, validate the configured graph, preserve unrelated labels and update only the stage. Native Project Status is a projection. Use built-in Project workflows when adequate; otherwise a pre-reviewed Actions workflow may reconcile stage labels to Project items. An Action can use GraphQL projectV2, fields and item IDs with approved fixed queries/mutations; no arbitrary GraphQL, shell or URL provided by users.

```mermaid
sequenceDiagram
  actor U as User
  participant A as Assistant
  participant G as Standard GitHub plugin
  participant I as GitHub Issue
  participant W as Native Actions
  participant P as GitHub Project
  U->>A: Move existing bug to Testing
  A->>G: Read issue and current labels
  G->>I: Read authorized issue
  I-->>A: Current state and evidence
  A->>G: Update stage label preserving other labels
  G->>I: Authorized update
  I-->>W: Candidate issues event
  Note over W: Verify event provenance, permissions and allowlist
  W->>P: Fixed GraphQL mutation if authorized
  P-->>W: Result
  W-->>I: Authorized status evidence if configured
  A->>G: Read issue and available run result
  A-->>U: Confirm issue change and report projection status (verified or pending)
```

## Security and constraints

- Standard plugin cannot submit arbitrary authenticated GraphQL or REST mutations. It cannot directly dispatch every workflow. Do not assume events from its managed connection trigger Actions; test actual actor and trigger behavior in a disposable repo. The repository GITHUB_TOKEN suppresses most recursively triggered workflow runs.
- GITHUB_TOKEN is repository-scoped. Organization Project access commonly needs an administrator-created GitHub App and installation token (preferred for organization Projects), or a narrowly scoped approved token. App authentication is native GitHub configuration, not a hosted service. No user must enter a token into ChatGPT. Admin secrets stay in Actions secret storage; never in source, issues or logs.
- No privileged command channel based on free-form comments, labels or commits. Verify trustworthy event identity; if the connector represents a bot without reliable end-user attribution, do not authorize elevated writes based on issue text. Limit projection to already authorized issues and allowlisted Projects; deny unresolved or mismatched scope. High-risk operations require independent admin approval. Do not grant a general-purpose elevated token to staff.
- Pin third-party Actions to verified immutable commit SHAs; restrict job permissions; do not run untrusted code with secrets. Use event JSON as data, never interpolate user input into shell. Prevent replay, concurrent stale updates, duplicate items and loops. Use idempotent reconciliation and reread state before write.
- Resolve organization ID, repo ID, issue node ID (or repo plus number), project node ID, field ID and option ID; names only discover candidates. Verify ownership, type and membership. Never hardcode publisher IDs. Revalidate mappings after rename/import. A shared definition needs impact review.
- No success claim until verified. Standard plugin may not read Project field values; use authorized non-sensitive workflow receipts only if available and correlated with request/issue/version. Otherwise report projection unverified. Do not fake direct API access.
- GitHub Free is a target, not a guarantee of feature availability. Monitor quotas, secondary limits, event latency, retries and secret permissions. Do not enable privileged Actions in the initial package.

## References

- [Projects API](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects)
- [Automating Projects using Actions](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/automating-projects-using-actions)
- [Triggering workflows](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow)
- [GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token)

## Administrator-only setup and ordinary-user access

Company administrators own installation, configuration, credentials, permissions and maintenance. Every ordinary user (engineering, management, business/support) uses their own ChatGPT account, installs or receives All-in-One Workspace Assistant, and connects the standard GitHub plugin using normal GitHub sign-in/authorization. Users must have the appropriate company membership and resource permissions. No user is required to create, paste, copy, store, configure or renew a personal API token, App private key, installation token, Actions secret, custom MCP connection, CLI or OpenAI API key. Normal connector authorization or organization approval may still be required.

A company-specific administrator-controlled private automation repository is the default production ownership boundary. The public distribution repository is not a shared cross-company credential store and must not host company credentials. Each company owns its dedicated GitHub App installation (when required), scoped permissions and protected Actions credentials. Short-lived installation tokens are minted inside the approved workflow and never returned to users or Assistant. Administrators maintain/rotate credentials and review permissions as needed; initial setup does not guarantee credentials never expire.

The direct connector uses the effective permissions of its actual connected identity. Actions using an App identity must independently verify trustworthy request provenance, caller authorization, allowed operation, target organization/resource IDs and current state. Organization membership alone is not authorization for elevated actions. If connector events cannot reliably identify the initiating user or no approved trigger exists, deny privileged execution and use administrator/native UI fallback. Ordinary users must not be asked to configure credentials as a workaround. Routine end-to-end chat-only operation is an acceptance requirement, not a currently proven capability.

See [Administrator installation and user onboarding](administrator-installation.md).
