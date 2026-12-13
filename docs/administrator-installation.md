# Administrator Guide

**All-in-One Workspace — Template 0.3.0 / ORAX 0.3.0 source candidate**

Install an independent Workspace in your own GitHub organization. The installer copies the managed configuration, templates, workflows, ORAX skills and bootstrap package into private organization-owned repositories. It does not create a fork of the public publisher repository or require a separate application server. ChatGPT is not required to run the installer.

## Before you start

- Create or select your own GitHub organization and sign in as its authorized owner. The publisher organization is not an installation target.
- Review existing repositories and membership. Organization Settings → Member privileges → Base permissions must already be **No permission**. Do not change an existing company's permissions without assessing the impact.
- The legacy `company-config` and new system repository names must not already exist. The installer refuses collisions; it does not overwrite, reset or adopt them.
- Use an interactive terminal with internet access. The launcher checks Node.js 20+ and GitHub CLI 2.65+ and offers prerequisite installation with your approval. Linux/macOS also needs curl; use supported official packages if your package manager provides outdated versions.
- Use your own GitHub CLI browser sign-in; never paste credentials into ChatGPT or set token/debug environment overrides for installation.

## 1. Install with one command

Choose **one** platform. Review the immutable launcher, engine and asset revision before running the command. The interactive launcher guides authentication, organization selection, settings, preview and explicit approval. Downloading the launcher does not itself approve organization changes.

### Windows — PowerShell

Windows PowerShell 5.1+ on Windows (or PowerShell 7 on Windows). Run this single command in an interactive terminal:

```powershell
$p = Join-Path $env:TEMP ('aio-install-' + [guid]::NewGuid().ToString('N') + '.ps1'); Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/Zhivixa/All-in-One-Workspace/6551ba3190e45fcba75e7e114aa97ae6ada52b08/installer/install.ps1' -OutFile $p -ErrorAction Stop; & $p
```

### Linux / Ubuntu / macOS — Bash

Run this single command in an interactive Bash terminal:

```bash
f="$(mktemp)" && curl -fsSL 'https://raw.githubusercontent.com/Zhivixa/All-in-One-Workspace/6551ba3190e45fcba75e7e114aa97ae6ada52b08/installer/install.sh' -o "$f" && bash "$f"
```

The installer uses the same engine and managed asset revision on both platforms. [Review PowerShell launcher](https://github.com/Zhivixa/All-in-One-Workspace/blob/6551ba3190e45fcba75e7e114aa97ae6ada52b08/installer/install.ps1) · [Review Bash launcher](https://github.com/Zhivixa/All-in-One-Workspace/blob/6551ba3190e45fcba75e7e114aa97ae6ada52b08/installer/install.sh) · [Review engine](https://github.com/Zhivixa/All-in-One-Workspace/blob/feaa1f771f862090f2813d1e62f8a28bfe857032/installer/configuration-bootstrap.mjs) · [Review managed assets](https://github.com/Zhivixa/All-in-One-Workspace/tree/112de961e7ff2015da70ddf9205e7c87dfe58fe6). Delete the temporary downloaded launcher after use.

**Optional read-only GitHub installation preview:** After the download and GitHub CLI authentication, run the same local launcher with the exact organization login and numeric ID, for example:

```powershell
& $p -Organization 'YOUR-ORG' -OrganizationId 'YOUR-ORG-ID'
```

```bash
bash "$f" --organization 'YOUR-ORG' --organization-id 'YOUR-ORG-ID'
```

Replace both placeholders with verified values. Omit `-Apply` / `--apply` to preview only (prerequisite installation may still change the local computer after consent). For actual installation, use the interactive one-command route above, or add `-Apply` / `--apply` to the reviewed target-specific command and complete the confirmation prompts.

## 2. Choose your initial configuration

| Installer question | Recommended empty-workspace setup |
| --- | --- |
| GitHub organization | Enter the actual login of your own organization; verify the displayed numeric ID. |
| Security mode | Standard (default; designed for GitHub Free and paid plans). Enhanced only when supported and needed. |
| Initial products and projects | No (default). Add real work later with ORAX or the authorized owner procedure. |
| Private Document Center | Yes (default) for an empty company knowledge repository; choose No for exactly two system repositories. |
| Optional ORAX capabilities | Keep the suggested selection or customize the required business/engineering domains. All five core modules are enabled; optional capabilities can be enabled later. Managed skill files are included even when their modules are disabled. |
| Automation runner | GitHub-hosted (default); a dedicated VM is not required. Self-hosted is optional. |
| CI/CD runner | Choose GitHub-hosted if the CI/CD module is enabled; configure later as needed. |
| Optional App activation | Skip when not ready. Privileged automation is not generally available for real-company installation. |
| Final confirmation | Review the exact resource plan; type the displayed organization login/ID confirmation. Additional resources require separate approval. |

No example products, projects, tasks, tickets, teams or users are installed by default. With the default Document Center choice, a third private documentation repository is requested separately; choose No if you want only the two private system repositories. No public help content or automatic access grants.

## 3. Verify your organization's Workspace

| Private repository | What is installed |
| --- | --- |
| `aio-workspace-config` | Company configuration, product/project definitions, workflow rules, issue forms, templates, runtime settings, owner operation tools and initially empty operational registry. Owner-only. |
| `aio-workspace-ai-assistant` | Organization-local ORAX managed source: 16 module definitions, 44 indexed skills, context and checkpoint schemas, policy and reviewed `core/bootstrap-plugin/`. Authorized staff receive Read only. |
| `document-center` (optional) | Empty company documentation structure, created through a separate reviewed request. |

Check that each expected repository is private and owned by the intended organization. Keep repository IDs, installation receipts and source commit privately. Verify the empty product/project registry, installed-version.json, matching system versions, assistant policy and enabled modules. Do not rerun blindly after partial failure; reconcile the receipts first.

## 4. Prepare ORAX for your organization

The installer deploys the company's ORAX source and small bootstrap package to GitHub, not directly to users' ChatGPT accounts.

1. In GitHub organization People, invite intended users through their own accounts. Assign appropriate teams and repository access using native GitHub administration. Keep the configuration repository owner-only; grant intended ORAX users Read on the private Assistant repository and only the required access to business repositories. Verify effective permissions. Do not grant ordinary users Write on managed Assistant source.
2. Give each user the exact organization login, numeric organization ID and Assistant repository ID. Share only the required identifiers, not credentials or operational data.
3. Each user connects their own GitHub account in ChatGPT, with organization approval where needed. If supported, use Plugin Creator to create or update the private ORAX plugin from that organization's reviewed `core/bootstrap-plugin/` at one immutable commit. Preserve package ID `master-company-assistant`. Follow the [ORAX loader installation instructions](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/plugins/aio-workspace-loader/README.md). No manual ZIP step, per-user API token or custom MCP is required by the design.
4. Complete any ChatGPT installation and activation prompts. Select ORAX and ask it to verify the approved organization, current version, enabled modules and GitHub commit without changing records.
5. Verify one allowed and one denied operation using an independent user account. If Plugin Creator, the connector or activation is unavailable for that account/device, do not claim a successful install; use native GitHub as fallback.

Users work with their own organization's ORAX; they do not need access to the publisher source or other companies' private repositories. The organization-owned skills are read at request time; changes to the local bootstrap package require a reviewed plugin update. See [repository-driven distribution](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/docs/repository-driven-assistant.md).

## 5. Start managing real work

Once access and the Assistant are verified, send users directly to the [ORAX User Guide](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/docs/orax.md). Start with an empty organization-specific registry; ask ORAX to help plan products, projects, tasks or support queues. Structural creation uses the approved owner procedure, not unrestricted AI writes. Review the plan and verify the native IDs before adding operational data.

- [Business-first setup and Document Center](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/docs/business-first-setup.md)
- [Owner operations and approved provisioning](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/docs/generation-2-operations.md)
- [Runtime configuration and optional capabilities](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/docs/runtime-configuration.md)
- [Access administration](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/docs/access-administration.md)

## 6. Updates and troubleshooting

No reinstall is needed to enable optional modules or configure a runner later. Use the approved owner runtime/Assistant publication commands. The previous generation's reset, resume and redeploy switches are not supported by this configuration-only installer. Existing organizations with system repositories need a reviewed update or recovery path. Do not bypass collision or authorization checks.

This is a source candidate, not a signed stable production release. The supported initial rollout is an explicitly authorized owner pilot; independent user/device acceptance and live fresh installation remain to be verified. Native organization administration is the real-company access route; privileged App automation and automatic signed updates retain their existing restrictions. See [release readiness](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/docs/installer-release-candidate.md) and [current checkpoint](https://github.com/Zhivixa/All-in-One-Workspace/blob/main/docs/current-checkpoint.md) for evidence. Historical Sandbox tests are evidence, not installation prerequisites for every company.
