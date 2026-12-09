# Generation 2 owner operations — candidate

This guide is primarily for a disposable approved Sandbox with the configuration-only generation installed. A bounded non-Sandbox local owner pilot is available; see [Production acceptance](production-acceptance.md). It is not an authorization to change the existing legacy pilot. Marketplace and automatic ChatGPT plugin distribution remain deferred.

## Install
Use [Quick start](quick-start.md) and the pinned current Windows or Unix launcher. Without a VM, select Standard and GitHub-hosted and decline both optional App prompts. The local owner CLI works independently of Apps and Actions; native Project membership/status may be maintained manually until sync is enabled. Approve the two private system repositories. Base repository permission must already be None. No operational repositories, products, projects, issues or teams are created. In a Sandbox, the installer offers private App registration/reuse after installation. This needs actual owner browser authorization. Select All repositories (recommended for automatically allocated future resources) or selected repositories including the registered scope. Selected mode requires GitHub installation access to new managed repositories before their scheduled sync can run. No synthetic acceptance issue is required.

## Create business resources
The Assistant accepts only business intent: project name and template, or product name, type and component switches. It generates an exact request, not a repository-selection dialogue.

Example Project request:
```json
{"kind":"project","request":{"key":"company-website","name":"Company Website","template":"website-management"}}
```
Example Product request:
```json
{"kind":"product","request":{"key":"sample","name":"Sample Product","type":"hybrid","components":{"manufacturing":false}}}
```
Use a local checkout of the organization's aio-workspace-config and authenticated owner CLI:
```sh
node core/tools/run-workspace-provisioning.mjs example-sandbox 123 456 request.json
```
Add --apply only after review in Sandbox. Non-Sandbox owner pilot requires a local request, --owner-pilot --apply and PILOT digest confirmation, exact installation binding, isolated automation and a durable lock. The executor requires digest-bound confirmation, verifies IDs and complete inventories, creates private resources and applies labels, forms, fields, named views and links. A shared repository is reused only after verified owner-only collaborator and team inventory. No implicit role grants. Registry and catalog publish together after readback. Partial failures retain an append-only local receipt; do not blindly retry. The Assistant may prepare a request file on a separate branch in the private config repo; the owner CLI can use requests/<key>.json@<exact-commit-sha> instead of a local path. A queued request is not active. The current standard GitHub connector cannot independently run this owner CLI or create all native resources. No arbitrary privileged request relay is installed.

## Work items and synchronization
Use a registered project:<key> label with canonical workflow, stage and type, and exact product label for a product-specific project. No duplicate Issue for another view. The scheduled sync resolves an explicit installation token scope from the registry. The candidate authorizes only the owner actor ID and verifies native event actor permissions, Project/field identity and link scope. A missing project label is skipped; ambiguous routes and conflicting existing managed membership are rejected. Projection is forward-only. Unapproved actors, independent roles, larger inventory limits (20 operational repos / 100 routed issues), native view filters/grouping and non-Sandbox operation remain acceptance gates. Never treat a queued or skipped run as a verified projection.

## Managed updates
The publisher must separately approve and sign an exact-successor release manifest with an offline Ed25519 private key, using tools/sign-workspace-release.mjs. The customer administrator independently verifies the public key and adds it at custom/update-signing-public.pem in both private system repositories. A GitHub Release asset named aio-system-release.json carries the signed envelope. No private signing key is stored in GitHub. Candidate mode, no published signing key or release exists. Automatic update requires an explicit AIO_AUTOMATIC_UPDATES_ENABLED=true variable in each repository, a valid signature and automatic-compatible policy. Only core/ files from an exact previous version and pinned source can change; workflow changes, deletions, schema migrations and protected paths are excluded. Each repository applies its own compatible signed update with its own contents-write token. Provisioning refuses version skew between the two repositories. Temporary cross-repo version skew is possible; inspect both receipts. Daily check is read-only if disabled, manual, missing key or no compatible release.

Owner-operated coordinated update/rollback:
```sh
node core/tools/run-workspace-update-apply.mjs update example-sandbox 123 456 aio-system-release.json
node core/tools/run-workspace-update-apply.mjs rollback example-sandbox 123 456 receipt.json
```
Add --apply for digest/identity confirmation. Rollback uses forward commits, never force-push, and refuses protected data changes, changed heads or ambiguous unrecorded commits. Multi-repository updates are not atomic; partial receipts require reconciliation. Scheduled apply logs contain before/after commit IDs. Live signature distribution, branch-policy interaction, scheduler, rollback and independent-role acceptance remain pending.

## Production boundary
No existing organization resources are modified by source CI. Native owner-only candidate code is not production certification. Native chat-only privileged execution, independent access, product edits, reset/recovery and distribution require separate validation. Do not deploy the generation over the legacy company-config installation automatically.

## Trusted AI request preview (candidate)

The earlier integrated regression run 48003509326 finished successfully on all three operating systems. New request-intake candidate: the Assistant can prepare a single-file same-repository PR from the current trusted default branch; an installed read-only workflow validates allowlisted native submitter identity, repository admin permission, revision, diff, schema, blob and deterministic plan, then uploads a digest-bound preview. The owner CLI accepts pr:<number>@<head-sha> and rechecks all bindings before native writes. No elevated credential, automatic merge, arbitrary script or privileged mutation is introduced by the bridge. New tests and live PR workflow acceptance are pending. The sync App only has read-only repository and Project-write permissions; repository creation requires a separately approved provisioning identity with broader administration permission. Do not silently expand the sync App or expose a broad key. Existing Sandbox, main, Marketplace and published plugins remain unchanged.

Use branch aio-request/<request-id>, add only requests/<request-id>.json, and open a non-draft PR against the default branch. The workflow checks out only the trusted base and fetches the JSON as data. Read the preview artifact and digest; no native resources are created. An owner can use the existing provisioning command with pr:<number>@<head-sha> as the request argument. The initial installation records its verified owner ID in registry/request-policy.json. Repository admin and policy authorization are rechecked; the owner executor additionally verifies current organization-owner membership. If the base or request changes, regenerate the preview rather than replay an earlier receipt.

## Privileged provisioning gateway candidate

See [Provisioning Gateway](provisioning-gateway.md). The previous trusted request-intake run 48052144858 completed successfully on Windows, Ubuntu and macOS. Privileged Gateway candidate implemented: a separate private organization-owned App uses repository_creation:write instead of administration:write (GitHub documentation supports the narrower repository creation permission). Administration:read, contents:write, issues:write, pull_requests:read, members:read, organization_projects:write and metadata:read are the remaining exact grants. Repository creation token is short-lived and has only creation and metadata; subsequent content/Issue writes use explicit bound repository IDs. No delete/transfer, membership changes, arbitrary API relay or untrusted checkout. This candidate requires All repositories for the separate provisioning App to avoid inaccessible new repositories; the synchronization App continues to support All/Selected. The provisioning private key is stored only in the protected aio-provisioning environment with an exact default-branch policy; no repository-level key, no ordinary-user token. Private environment support may require GitHub Team or Enterprise; no plan purchase or settings change has been made. A native owner-authored unedited AIO APPLY <reviewDigest> PR comment, live owner membership, fresh guard, current immutable plan and attempt tag gate writes. Current owner-only access checks, repository and Project identity, registry commit verification and partial receipts remain. Candidate source and mocked policy tests are not live App compatibility proof. The native connector's comment authorship and actual trigger must be tested. Owner must create/approve the separate App in GitHub and configure the protected environment; the installer offers a one-time local helper. Existing pilot, main, Marketplace and published plugin unchanged.

## Runtime configuration
See [runner and security settings](runtime-configuration.md). Standard supports Free; Enhanced is optional. Automation and build runners are independently selectable; no live registration or deployment has been performed.
