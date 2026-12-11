# ADR-003 — Core user, team and permission management

Date: 2026-12-10  
Status: Accepted Phase 1 scope extension; source implemented and partial native acceptance; automated execution not certified.

## Context

Organization administrators need to invite users, manage teams and members, assign or revoke repository roles and audit effective access from the unified workspace. Standard GitHub connector does not expose these write operations. Existing architecture already uses native REST and GraphQL with an owner-approved fixed execution boundary. Finalization remains delta-only; this is the specifically approved scope extension.

## Decision

Keep access administration in core System Administration and Security Permissions. Use the fixed typed REST engine for 13 operations and a local authenticated owner CLI, plus a separately scoped, disabled-by-default GitHub Actions candidate. GraphQL remains the native route for Project V2 where supported, not a universal replacement for REST. Verify live owner, exact organization and target identities, plan digest, approval, current state, lock and native postconditions. Preserve private recovery evidence and inherited versus direct access distinction.

Automation uses separate private Access App, selected registered repositories, metadata read, organization members write, repository administration write with single-target admin write tokens. Protected config excluded from App selection and grant targets; non-owner Assistant access read-only; no owner promotion/removal or admin grants. Candidate activation is limited to Sandbox/Standard with ready Automation runner and other privileged automation paused. Email invitation, organization-member removal and empty-team deletion stay local; automated username request route requires an immutable owner-authored single-file PR, native preview/apply approval, expiry/replay guard and verified readback. No arbitrary API endpoint inputs, extra user-facing plugin, custom MCP, or user credentials.

## Alternatives and consequences

Direct standard connector alone is insufficient. Expanding existing synchronization/provisioning App permissions would combine trust boundaries; separate scoped App chosen for isolation. Generic REST/GraphQL relay would weaken authorization; fixed operation vocabulary chosen. Owner CLI enables VM-free verification but requires owner interaction; Actions needs explicit setup, runner readiness, token-scope proof and live actor testing. Permission inheritance and Project-specific roles are separate from direct repository grants. No general production automation claimed.

## Evidence and references

[Access administration](access-administration.md), [verification index](verification-index.md), [native engine](../tools/workspace-access-policy.mjs), [workflow](../starter/system/aio-workspace-access.yml), [CI 48711406631](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/48711406631). Team creation, three Read grants and corrected lock release verified live; remaining acceptance in current checkpoint.
