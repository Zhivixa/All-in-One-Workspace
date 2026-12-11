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

The Assistant prepares the typed request in the user's language, verifies native permissions when available, and explains the owner route. The standard GitHub connector currently lacks membership/team mutation tools. Do not claim chat-only execution, add broad admin privileges to the provisioning/synchronization Apps, or use raw API relays. Email invitations stay on the local owner route. The separate disabled-by-default Access Administration Actions gateway reuses the same fixed request engine. Source implementation is available; activation and live verification remain required.

Official references: [organization members](https://docs.github.com/en/rest/orgs/members), [team membership](https://docs.github.com/en/rest/teams/members), [team management and repository grants](https://docs.github.com/en/rest/teams/teams), [repository collaborators](https://docs.github.com/en/rest/collaborators/collaborators). Source tests are not live access acceptance.

## Optional chat-to-Actions gateway (candidate; disabled by default)

The organization owner may deploy the reviewed workflow and access assets to the protected private configuration repository. Do not change the existing provisioning/synchronization App. This candidate is Sandbox-only, Standard security mode only, and requires a ready configured Automation runner. Enhanced-mode automation is not implemented; use the authenticated local route. No automatic installation, grant or activation.

Create a separate private organization-owned GitHub App, with webhooks disabled and exactly Metadata read, organization Members write, repository Administration write. Install on **selected repositories only**: the registered private business repositories, internal Document Center (if present), and Assistant repository. Never select the protected configuration repository or unrelated repositories. Use the explicit owner activation command below to verify the App and exact selected inventory and store its local key in the protected owner-only configuration repository. No ordinary-user key. Reconcile selection when registered resources change. The broker verifies App identity, permissions, the exact installation inventory and token scopes; write tokens for repository administration are single-target. Organization membership writes inherently operate at organization scope. No ordinary-user keys. No automatic App provisioning is supplied. The owner-controlled activation CLI verifies the exact installed managed files, private configuration, selected App, runtime readiness and absence of existing settings before writing anything. Other privileged automation must remain paused during this access acceptance pilot.

For a username-based non-destructive request, the Assistant prepares one typed JSON file at access-requests/<key>.json on a separate branch aio-access/<key> from the exact current default branch of the configuration repository; open an owner-authored non-draft same-repository PR. No other files, credentials, emails or private employee records. Native owner posts AIO ACCESS PREVIEW on the PR (not a bot or an arbitrary user); read the corresponding ACCESS_PREVIEW_VERIFIED plan and digest, review affected roles and access, then the native owner posts AIO ACCESS APPLY <digest> in a new comment. Do not merge the PR. The executor checks immutable PR/blob identity, live owner membership, expiry, actor, protected config, Assistant audience, current native state, exact App scope and fresh plan digest. It reserves a nonreplayable attempt tag and shared lock before mutation, then verifies readback and releases the lock only after success. Close the PR after reviewing the receipt. Retain any failed lock and receipts; do not retry blindly.

Email invitations, deletion of teams and removal of organization members remain local owner operations because personal data or organization-wide dependency checks must not be exposed to this selected-scope automated route. No admin grants, owner promotions, cross-organization calls or raw endpoint dispatch. Invitation acceptance is separate from the pending receipt. Actual native comment/event attribution, App installation permissions, permission propagation, deployment and live connector-to-Actions execution have not been tested. The source tests verify the fixed request and authorization contracts, not a successful live action.

### Explicit activation

After deploying the reviewed managed assets and creating the separate private App in GitHub settings, run from an installed configuration checkout (or the identical reviewed source tools):

```sh
node core/tools/run-workspace-access-activation.mjs SANDBOX ORG_ID CONFIG_ID
node core/tools/run-workspace-access-activation.mjs SANDBOX ORG_ID CONFIG_ID --apply
```

Use tools/ instead of core/tools/ in the publisher checkout. The second command requires explicit ENABLE ACCESS confirmation and the local PEM path, verifies token scope, writes the secret and variables with the gateway disabled, then enables it last after readback. Do not send PEM contents or secrets in chat. If interrupted, leave disabled and reconcile. This is a candidate route, not live activation evidence.
