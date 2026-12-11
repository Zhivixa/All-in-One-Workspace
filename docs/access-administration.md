# User, team and access administration

System Administration is a core module; no separate plugin or custom MCP is required. The candidate exposes fixed REST operations through the authenticated owner CLI. GitHub is the source of truth for organization membership, teams and effective access. Do not write team membership or permission information into the public publisher or ordinary-user Assistant repository. Existing registry business bindings are used to identify repository targets, not as an access-control substitute.

## Supported request operations

| Operation | Request fields besides operation |
| --- | --- |
| audit | none |
| audit-user | username |
| invite-user | exactly one of username or email; optional team slug |
| remove-user | username (active non-owner only) |
| create-team | name, optional description and parent slug |
| update-team | team slug, name and/or description |
| delete-team | team slug (empty, unlinked, no child teams or invitations only) |
| set-team-member | team, username, role (member or maintainer) |
| remove-team-member | team, username |
| grant-team-access | team, repository key/name, permission |
| revoke-team-access | team, repository key/name |
| grant-user-access | username, repository key/name, permission |
| revoke-user-access | username, repository key/name |

Allowed repository roles: pull (Read), triage, push (Write), maintain. No admin grants or owner promotion/removal. The configuration repository is never a grant target. Assistant repository is read-only for non-owners. Business repositories must be registered, private and bound by numeric/node IDs; the private Document Center is supported. An ordinary member must accept an invitation before receiving direct repository access. Public resources are not permission targets. Team deletion is restricted; check Project/team references separately. Inherited access may survive revocation; report the remaining effective role rather than claiming all access is removed. The audit-user command covers registered private repositories and team membership, not every organization-wide or Project permission.

## Owner route

Create a private local JSON file, e.g. `{"operation":"create-team","name":"Acceptance Readers"}`. Do not commit it, especially if it contains an email. From the reviewed source checkout use:

```sh
node tools/run-workspace-access.mjs ORGANIZATION ORG_ID CONFIG_ID request.json
node tools/run-workspace-access.mjs ORGANIZATION ORG_ID CONFIG_ID request.json --apply
```

From an installed configuration checkout, use `core/tools/run-workspace-access.mjs`. Preview has no writes. Apply requires the exact ACCESS digest, live owner identity, matching system receipts and owner-only configuration, a revalidated plan, a recovery lock and native readback. The local journal may contain personal data; keep it private. If verification fails, stop and reconcile; no blind replay or automatic rollback. Candidate mutations are limited to disposable Sandbox organizations. No teams/users are created automatically by installation.

## Assistant workflow

The Assistant prepares the typed request in the user's language, verifies native permissions when available, and explains the owner route. The standard GitHub connector currently lacks membership/team mutation tools. Do not claim chat-only execution, add broad admin privileges to the provisioning/synchronization Apps, or use raw API relays. Email invitations stay on the local owner route. A separate approved least-privilege access automation route may reuse the fixed request engine; activation and native actor/permission checks are required before any automated writes.

Official references: [organization members](https://docs.github.com/en/rest/orgs/members), [team membership](https://docs.github.com/en/rest/teams/members), [team management and repository grants](https://docs.github.com/en/rest/teams/teams), [repository collaborators](https://docs.github.com/en/rest/collaborators/collaborators). Source tests are not live access acceptance.
