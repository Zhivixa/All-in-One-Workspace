# ADR-001 — Standard GitHub plugin and native Actions

Date: 2026-12-07  
Status: Accepted by the project owner; operational feasibility not yet validated.

## Context and decision

GitHub is the target system of record for company management, engineering, product planning, ticketing and documentation. Three user groups must work through their own GitHub identities and the standard ChatGPT GitHub plugin on supported mobile, desktop or web clients. Reuse ClickUp business semantics, not its UI hierarchy.

A skills-only All-in-One Workspace Assistant uses available standard connector tools first. The connector currently exposes repository/files, issues, comments, PR and selected Actions operations, but no general authenticated GraphQL query/mutation, direct Projects management, repository creation or release creation tools. Skills cannot acquire the connector OAuth token or add tools. Official Projects Toolset is optional only if exposed by the standard connector.

Prefer built-in Project automation; if insufficient, use narrowly scoped, administrator-configured GitHub Actions for allowed REST/GraphQL operations. No arbitrary API/shell relay. No custom/self-hosted MCP, external middleware, database or OpenAI API. Target GitHub Free, subject to feature and plan validation.

## Alternatives and consequences

Direct standard connector only is simplest, but currently lacks Projects operations. Custom or self-hosted MCP and external API gateways were rejected for user simplicity and maintenance. Actions may need organization-scoped credentials, consume compute quota and introduce asynchronous execution. A one-time organization administrator setup is acceptable as a candidate, not yet a proven zero-configuration deployment. Never require end users to provide additional tokens. If secure identity and permission enforcement are not feasible, use the native UI for that operation. Keep ClickUp until parity, security and usability gates pass.

## Administrator-only setup and ordinary-user access

Company administrators own installation, configuration, credentials, permissions and maintenance. Every ordinary user (engineering, management, business/support) uses their own ChatGPT account, installs or receives All-in-One Workspace Assistant, and connects the standard GitHub plugin using normal GitHub sign-in/authorization. Users must have the appropriate company membership and resource permissions. No user is required to create, paste, copy, store, configure or renew a personal API token, App private key, installation token, Actions secret, custom MCP connection, CLI or OpenAI API key. Normal connector authorization or organization approval may still be required.

A company-specific administrator-controlled private automation repository is the default production ownership boundary. The public distribution repository is not a shared cross-company credential store and must not host company credentials. Each company owns its dedicated GitHub App installation (when required), scoped permissions and protected Actions credentials. Short-lived installation tokens are minted inside the approved workflow and never returned to users or Assistant. Administrators maintain/rotate credentials and review permissions as needed; initial setup does not guarantee credentials never expire.

The direct connector uses the effective permissions of its actual connected identity. Actions using an App identity must independently verify trustworthy request provenance, caller authorization, allowed operation, target organization/resource IDs and current state. Organization membership alone is not authorization for elevated actions. If connector events cannot reliably identify the initiating user or no approved trigger exists, deny privileged execution and use administrator/native UI fallback. Ordinary users must not be asked to configure credentials as a workaround. Routine end-to-end chat-only operation is an acceptance requirement, not a currently proven capability.

See [Administrator installation and user onboarding](administrator-installation.md).
