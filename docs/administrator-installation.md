# Administrator installation and user onboarding

Status: approved deployment requirement; implementation and multi-account acceptance pending.

## Administrator-only setup and ordinary-user access

Company administrators own installation, configuration, credentials, permissions and maintenance. Every ordinary user (engineering, management, business/support) uses their own ChatGPT account, installs or receives Master Company Assistant AI, and connects the standard GitHub plugin using normal GitHub sign-in/authorization. Users must have the appropriate company membership and resource permissions. No user is required to create, paste, copy, store, configure or renew a personal API token, App private key, installation token, Actions secret, custom MCP connection, CLI or OpenAI API key. Normal connector authorization or organization approval may still be required.

A company-specific administrator-controlled private automation repository is the default production ownership boundary. The public distribution repository is not a shared cross-company credential store and must not host company credentials. Each company owns its dedicated GitHub App installation (when required), scoped permissions and protected Actions credentials. Short-lived installation tokens are minted inside the approved workflow and never returned to users or Assistant. Administrators maintain/rotate credentials and review permissions as needed; initial setup does not guarantee credentials never expire.

The direct connector uses the effective permissions of its actual connected identity. Actions using an App identity must independently verify trustworthy request provenance, caller authorization, allowed operation, target organization/resource IDs and current state. Organization membership alone is not authorization for elevated actions. If connector events cannot reliably identify the initiating user or no approved trigger exists, deny privileged execution and use administrator/native UI fallback. Ordinary users must not be asked to configure credentials as a workaround. Routine end-to-end chat-only operation is an acceptance requirement, not a currently proven capability.

## Administrator setup (once per company, with ongoing maintenance)

1. Create or select the company's GitHub Organization. Verify its native ID, ownership, plan and base permissions; invite users and assign least-privilege teams.
2. Review the selected Company Master Template version and company catalog. Prepare an administrator-only execution location. For independent deployment, place reviewed automation in an owner-controlled private repository belonging to the target company. A truly empty organization can require initial owner UI bootstrap.
3. Install or approve the standard ChatGPT GitHub connector for the organization and scope its repository access. Users connect their own accounts; never share the owner's ChatGPT account or GitHub credentials.
4. If Actions need organization API permissions, create a dedicated GitHub App with the minimum required permissions, install it only in the target organization, and store its private key as a protected Actions secret. Store non-secret App identifiers/configuration as variables. Do not place secrets in source, issues, docs, logs, ChatGPT messages or Assistant packages. Review repository/branch access and protect the workflow execution path before enabling credentials. See [repository provisioning](repository-provisioning.md) for generic credential requirements. Production per-company provisioning remains to implement and validate.
5. Review dry-run results, deploy approved resources, bind native IDs, configure allowed Projects/fields/views, validate triggers and permissions. Manual dispatch of a reviewed provisioning workflow is an administrator action; standard connector dispatch is not currently available. Do not activate elevated event-driven operations until identity and authorization tests pass.
6. Provide the company onboarding guide and make the skills-only Assistant available through the supported private plugin sharing or installation mechanism. Personal-account installation and managed Marketplace access must be verified. See [installation and updates](installation-and-updates.md).
7. Test the three ordinary user groups using separate accounts, normal connector authorization only, and verify denied access as well as successful requests. Maintain credentials, revoke departed users' access, rotate keys when required, and review updates.

## Ordinary user onboarding

- Sign in to your own ChatGPT account.
- Connect the official GitHub plugin with your own GitHub account; complete normal authorization or request organization approval when required.
- Install/select the supplied Master Company Assistant AI using the supported distribution mechanism.
- Identify the company and start working. No extra API token, secret, App setup, CLI, custom MCP or server configuration.
- If access is missing, ask the company administrator for the appropriate GitHub permission; never request another person's token.

```mermaid
flowchart TD
  ADM["Company administrator"] --> CFG["One-time company setup and ongoing maintenance"]
  CFG --> ORG["Organization membership and resource permissions"]
  CFG --> SEC["Protected Actions configuration and App credentials"]
  ENG["Engineering"] --> CHAT["Own ChatGPT account"]
  MGT["Management"] --> CHAT
  STAFF["Business and support"] --> CHAT
  CHAT --> AI["Master Company Assistant AI"]
  AI --> PL["Standard GitHub plugin with normal sign-in"]
  PL --> DIRECT["Authorized direct operations"]
  PL --> EVT["Approved request or native event"]
  EVT --> AUTH["Verify caller identity and scope"]
  SEC --> ACT["Fixed GitHub Action"]
  AUTH --> ACT
  ACT --> API["REST or GraphQL using short-lived token"]
  DIRECT --> ORG
  API --> ORG
  AUTH -->|"Cannot verify"| DENY["Deny or administrator fallback"]
```

## Acceptance gates

| Check | Expected |
|---|---|
| Ordinary user in each of three groups | Normal GitHub sign-in only; no personal API token or additional integration |
| Independent organization | Its own config, credentials and identity registry; no access to publisher credentials |
| User without resource permission | Denied or missing coverage; never use an elevated App to bypass |
| Connector actor cannot be attributed | Privileged action denied; administrator fallback |
| Admin provisioning | Protected execution with verified owner/IDs and approved plan |
| Departed user | Access revoked and no continued privileged operation |
| Private Assistant distribution | Separate account can obtain/install the intended release using supported mechanism |
| Mobile and desktop | Actual supported chat-only routine paths tested separately |

No live multi-account, privileged Action trigger, or complete chat-only test is currently certified.
