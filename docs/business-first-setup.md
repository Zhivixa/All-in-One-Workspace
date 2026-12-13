# Business-first onboarding and hybrid Document Center

The installer first asks whether to configure products and projects. Enter business names, choose product presets and project categories, customize project names, and optionally add company-wide projects. Repository naming and allocation are derived automatically. Skip the business stage for a minimal installation. Suggested optional Assistant capabilities follow selected work; an advanced prompt allows manual selection. Change capabilities later via the owner runtime configuration. Enabling a capability never creates a repository or grants permission.

The two private system repositories are installed first. The optional, default-selected private Document Center and each selected Product/Project request are provisioned afterward through individual reviewed owner digests. No public resource or sample task is created on installation. A canceled or failed second stage leaves the installed core and any completed receipts intact; reconcile before continuing, never rerun the entire installer over existing system repositories.

## Naming and allocation
- Product project: `<product-key>-<project-name-key>` (private, dedicated by default).
- Company-wide project: `general-<project-name-key>` (private).
- Explicit common software component business project: `shared-<project-name-key>` (private). To reuse later, a product software project request may reference the registered common business project with `commonProjectKey`. The planner and native execution must verify matching role/access and exact IDs. It does not grant access or adopt existing repositories.
- Collisions stop before creation; no rename, merge, overwrite, or deletion. Existing product/component keys are stable.

## Internal documentation
The owner may create the private company Document Center during setup or later. Its README links company knowledge, policies, procedures, knowledge base and document discovery. Product guides belong to a product documentation project; each project repository has `docs/` and a reference marker. The Assistant discovers documents using the viewer's native GitHub permissions, not a shared index of confidential metadata. The central directory is deliberately not a static list of all private repositories: even document titles may be restricted. Read-only fallback (from an authorized local source checkout):
```sh
node core/tools/run-workspace-document-index.mjs ORGANIZATION ORG_ID
```
Owners can create the internal center separately:
```sh
node core/tools/run-workspace-document-center.mjs ORGANIZATION ORG_ID CONFIG_ID internal --apply
```
No access grants are automatic; review native repository collaborators and teams.

## Public help and Wiki
Public help is always separately approved by the owner. Never change a private product/source repository to public. Create a help-only public repository and the public-help web landing index if absent:
```sh
node core/tools/run-workspace-document-center.mjs ORGANIZATION ORG_ID CONFIG_ID prepare-public PRODUCT_KEY "Public Product Name" --apply
```
For an independent public resource, use `prepare-resource "Public Resource Name" --apply`. Omit --apply for preview. Confirm the displayed PUBLISH digest. This creates a public repository with Wiki enabled but does not populate or copy private material. In the public help repository's native Wiki UI, verify editing is limited to authorized collaborators, initialize Home, and add only explicitly reviewed public material. Public Wiki works with public GitHub Free repositories. Confirm anonymous viewing. Then:
```sh
node core/tools/run-workspace-document-center.mjs ORGANIZATION ORG_ID CONFIG_ID publish-public PRODUCT_KEY --apply
```
For a resource, use `publish-resource "Public Resource Name" --apply`. The command checks the public Wiki Home anonymously, records the reviewed Home hash, and updates the public-help README with public title and Wiki URL only. The README is the central public web landing page; a separately branded site or Wiki landing page is not required. It lists only approved published entries, not prepared entries or private source links. Manual review of all Wiki pages and edit permissions remains essential; the hash checks Home only. Public content is visible as soon as published in the Wiki, before index linking, and removing a link cannot undo disclosure.

These owner document operations require isolated privileged automation and a reviewed installation; if Apps have been activated, reconcile the existing policies and workflows before executing. No automatic publication, public permission grants, or production certification. Live Wiki initialization, discovery under distinct user access, and provisioning remain acceptance items.
