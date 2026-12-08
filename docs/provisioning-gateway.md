# Privileged Provisioning Gateway — generation 2 candidate

## Purpose and boundary
The administrator requests a Product or Project in ChatGPT and approves the business plan. The Assistant does not ask which repository to create. A trusted default-branch GitHub Actions workflow consumes a single-file request PR and a native approval, verifies identities and calls a fixed provisioning executor. It never checks out request code. No long-lived personal token, generic shell relay or external server is introduced. No native deployment is certified yet.

## Separate App setup
Create a new organization-owned private App (e.g. AIO Provisioning), disable webhooks, and approve exactly these permissions:
- Repository: Repository creation = Read and write; Administration = Read-only; Contents = Read and write; Issues = Read and write; Pull requests = Read-only; Metadata = Read-only.
- Organization: Members = Read-only; Projects = Read and write.
- No other permissions. Do not grant Administration write. Install the provisioning App on All repositories. The old synchronization App is not changed; it supports either installation mode.

Generate a local private key. Do not paste it into a chat or commit it. The configuration-only installer offers gateway setup after the two system repositories exist. Alternatively run from the local installed config checkout:

```sh
node core/tools/run-workspace-gateway-activation.mjs example-sandbox 123 456
```

Add --apply for interactive owner identity confirmation, App ID, Client ID and local PEM path. The helper checks App identity and permissions, installation and scoped token, creates or verifies an empty exact-default-branch environment, stores the key as an environment secret, commits the policy and enables the variable last. If private environment branch policy is unavailable, stop; do not substitute a repository secret or broaden the key. GitHub Free private repositories may not support this protection. Preserve partial setup receipts; never register duplicate Apps.

## Request path
1. Assistant creates one new request JSON on aio-request/<request-id> and opens a non-draft same-repository PR.
2. Read-only preview recomputes the exact business plan and produces PREVIEW_VERIFIED and reviewDigest. The owner approves the actual plan in chat.
3. With explicit approval, the Assistant posts the exact comment AIO APPLY <reviewDigest> through the owner's standard GitHub connector. If it is not attributed to the actual allowlisted owner account, the gateway denies it; the owner may post that exact comment personally in GitHub as fallback.
4. The gateway recomputes the plan, validates immutable request and comment author/body, rechecks live owner membership and trusted branch, verifies the protected environment, then reserves a durable attempt tag before any business creation. It mints short-lived scoped tokens and uses only fixed native creation, label, field, view and link operations. No destructive or permission-grant commands.
5. Read actual terminal run, artifact and registered IDs; only GATEWAY_VERIFIED plus registry readback establishes completion. Do not merge the request PR automatically. Do not replay a consumed digest, edited comment, stale branch or partial attempt. New request is not a workaround for orphaned resources.

## Constraints and acceptance
Candidate is restricted to approved disposable Sandbox, one allowlisted native organization owner, private owner-only repositories, max eight Projects per request. Repository creation-only permission and native App GraphQL behavior must pass live tests; if unavailable do not silently escalate. All-repositories installation allows the protected App key to mint broader tokens than the runner uses; protect the key and default-branch writer boundary. Explicit scope, expiry, revocation, owner validation, fail-closed collision handling and durable attempt tags are defense in depth. A failure after native writes requires manual reconciliation; no automatic deletion or retry. No full transaction across native resources, no role-grant or product-edit certification. Marketplace remains deferred.

References: https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app ; https://docs.github.com/en/rest/repos/repos ; https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments .
