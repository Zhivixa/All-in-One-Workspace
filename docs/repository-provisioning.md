# Repository provisioning — reusable engine

The standard ChatGPT GitHub connector may not expose repository creation even though GitHub REST supports POST /orgs/{org}/repos. The included [repository provisioning engine](../tools/repository-provisioner.mjs) validates private repository proposals, refuses unbound collisions, preserves existing verified IDs, verifies returned ownership and visibility, and reads back each created repository. It has no credentials or network transport of its own. The [fictional manifest](../examples/repositories.example.json) and [mock tests](../tools/test-repository-provisioner.mjs) are examples only; do not use fictional IDs in live deployment.

## Administrator setup

Create/select the target organization. Use a separate owner-controlled private automation repository. Review and copy approved code, supply the verified organization login/ID and desired private repository manifest, and validate a dry run. A dedicated company-owned GitHub App may be configured with repository Administration read/write and installed only on the target organization for repository provisioning. Store the App ID as a protected variable and private key as an Actions secret. Scope and rotate credentials; use short-lived installation tokens and validate installation account and request authorization. Never put these credentials in the public distribution repository, issue text or ChatGPT messages. The engine requires a reviewed company-specific workflow/transport; there is no live apply workflow in this public preview.

Use native UI/manual dispatch where the standard connector lacks the operation. Ordinary users never configure API tokens. No automatic repository adoption, deletion or rename. After partial failure, verify IDs and record bindings before retrying. See [administrator setup](administrator-installation.md), [Action design](action-design.md) and [security](automation-and-security.md).

Run offline tests from the repository root with Node.js 20 or newer: `node tools/test-repository-provisioner.mjs`. Live creation and actual workflow execution are not certified. The distribution repository is not an execution host for company credentials.

Official reference: [Create an organization repository](https://docs.github.com/en/rest/repos/repos#create-an-organization-repository).
