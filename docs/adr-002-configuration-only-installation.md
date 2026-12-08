# ADR-002 — Configuration-only installation and organization-owned assistant
Date: 2026-12-08
Status: Accepted direction; implementation candidate, not production-certified.

## Context
The administrator manages Products, Projects and Tasks, not GitHub repository topology. The prior sample deployment and publisher-owned runtime Assistant are superseded for new installations. Existing pilot receipts remain historical evidence.

## Decision
- REQ-001: Install only two private infrastructure repositories, aio-workspace-config and aio-workspace-ai-assistant. Create no operational repositories, Projects, products, issues or teams. Preserve unrelated resources; no implicit adoption or migration.
- REQ-002: Apply a Project Template or the single configurable Universal Product Template on demand. All operational tasks are real repository-backed issues. Allocate dedicated or shared repositories automatically by template, stable identity and compatible access policy; never ask an administrator to choose a repository. Dedicated support isolates restricted data. Sharing requires verified native permissions, not just matching labels.
- REQ-003: Copy the approved Assistant package into the organization's own repository. The organization's versioned configuration is authoritative at runtime. No dependence on the publisher's runtime access.
- REQ-004: Versioned pull-based GitHub updates; daily release detection, policy-based candidate selection, integrity and compatibility checks, approval for features/breaking changes/schema migrations, rollback receipts. Never upload organization data to publisher.
- REQ-005: Marketplace distribution and device/plugin automatic synchronization explicitly deferred. No marketplace import or configuration is performed by this candidate.
- REQ-006: Managed core/ is separated from organization-owned custom/, catalog/ and registry/. Never overwrite organization data, identities, access, secrets or local customizations during an update.
- REQ-007: Reserve aio-workspace- prefix for infrastructure repositories. Operational names derive from project/product keys and template policies; titles remain administrator-selected.
- Retain the previously approved All/Selected GitHub App installation choice and explicit per-operation token restrictions. The legacy synthetic fixture activation must not run as part of an empty install.

## Alternatives
Sample deployment: rejected for the default install because it pollutes the customer organization. Draft Issues: rejected as the canonical work-item type because they lack repository Issue features. Manual repository selection: rejected in favor of deterministic policy. Central publisher-owned Assistant: rejected as a runtime dependency. Marketplace synchronization is deferred, not assumed.

## Implementation and acceptance boundaries
The new configuration-only bootstrap and pure planners are isolated from the previous sandbox fixture paths. This is a staged candidate. Native generic provisioning, App activation without a fixture, role grants, project-specific membership/routing, live view filtering, secure automated update application and migration/rollback are separate acceptance gates; the standard GitHub connector alone does not provide all required mutations. Use owner-approved native execution only. No current Sandbox resources or installed plugins are modified. Release metadata remains preview until acceptance. Release Management initially uses the shared planning repository; cross-product reporting associations require a separately verified access-safe linking path.

## Implementation checkpoint

Generation 2 candidate source now includes the two-repository Installer, owner-operated native provisioning executor, fixture-free App activation supporting All/Selected, registered Project routing with a scoped token and execution guard, signed managed update checking/application and owner-controlled forward-commit rollback. The previous cross-platform CI succeeded; new integration CI and live acceptance are pending. Candidate operations are intentionally limited to an approved disposable Sandbox, owner-only shared repositories and owner-authorized issue events. No role grants, direct privileged AI dispatch, Marketplace or automatic ChatGPT plugin updates are claimed. Automatic GitHub updates require verified signing-key trust, approved signed release and explicit owner opt-in; no signing key/release was published. Existing pilot and main unchanged.
