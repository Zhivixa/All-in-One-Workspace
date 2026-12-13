# Quick start — generation 2 (0.3.0 candidate)

**No dedicated VM is required to install the core.** Start in your explicitly authorized target GitHub organization using an owner account and organization base repository permission None. Existing system/legacy repository names must be absent; real-company rollout remains an explicit owner pilot, not a certified production release. Privileged automation and automatic signed updates are restricted to Sandbox. An explicit local owner-operated pilot is available for a verified non-publisher organization; this is not unrestricted production authorization. Free is supported by the Standard security design; actual fresh generation 2 Free installation remains unverified.

## 1. Install
Run one of the pinned PowerShell or Bash commands in the [Administrator Guide](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/docs/administrator-installation.md#1-install-with-one-command). Select Standard, optionally describe products and business projects, accept or skip the private Document Center, review suggested Assistant capabilities, and choose GitHub-hosted for Automation. See [business-first setup](business-first-setup.md). Choose GitHub-hosted CI/CD if that module is enabled. Decline both optional App setup prompts if not ready. Two private system repositories are always expected. Optional private Document Center and selected business resources are created only after separate approval; skipping both leaves an empty operational registry. No public repository or sample task is created. Existing legacy or system names stop installation. Do not overwrite or reset an existing organization. If choosing self-hosted before the runner is ready, configuration workflows remain disabled until verified.

## 2. Start managing work
Install and select the organization-owned ORAX loader using the [Administrator Guide](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/docs/administrator-installation.md#4-prepare-orax-for-your-organization) and work through the [ORAX User Guide](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/docs/orax.md). If an approved Assistant install path is unavailable, follow the installed operating contract manually; copying source to GitHub alone does not install a ChatGPT plugin. The owner can provision the first registered business Project or Product with the local GitHub CLI and Node.js (no VM or App key).

Create a local request.json, for example:
```json
{"kind":"project","request":{"key":"internal-operations","name":"Internal Operations","template":"general-operations"}}
```
From the installed configuration repository checkout, using actual organization and repository IDs:
```sh
node core/tools/run-workspace-provisioning.mjs example-sandbox 123 456 request.json
```
Review the plan; append --apply only after approval in Sandbox. For non-Sandbox local owner pilot, append --owner-pilot --apply; explicit PILOT digest confirmation and isolated automation are required. Check native IDs and registry receipt. The executor is a candidate, not a certified live deployment. Never blindly repeat a partial creation. Use the registered repository and canonical labels for subsequent Issues, and add/update Project items in the native UI when automatic projection is not enabled. The standard connector may support issue/file/PR operations but not every Project mutation, workflow dispatch or release action.

## 3. Enable automation later
When the dedicated Automation VM is registered and accessible, use the [runtime configuration](runtime-configuration.md) owner command to change labels/host reference; no reinstall. Enable the separate synchronization or provisioning App only when needed, with verified scope and trusted writers. Standard repository secrets are not equivalent to protected private environments. For Free, use Hosted selectively or self-hosted when ready; scheduling and API limits still apply. Signed automatic updates require a separately approved stable release and trust key. No automatic device or Marketplace distribution is supplied.

## 4. Verify before expanding
Use [Generation 2 operations](generation-2-operations.md) and the [module guide](modular-assistant.md). Follow the single-pass [Production acceptance handoff](production-acceptance.md) to verify native Product/Project/Issue creation, repeat/no-duplicate behavior, permission boundaries and independent access. Core source and regression tests are not live acceptance. Keep the earlier published preview and historical pilot separate.

Repository-driven distribution: see [protocol 1](repository-driven-assistant.md). Local approved Assistant policy and dynamic catalog are separate from native permissions. No Marketplace or automatic installed-package rewrite; package distribution and live mobile acceptance remain pending.

For administrator-approved users, teams, invitations and repository access, see [Access administration](access-administration.md). No users or teams are created by default.
