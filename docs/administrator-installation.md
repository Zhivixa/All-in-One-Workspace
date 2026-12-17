# Administrator Guide

Install an empty All-in-One Workspace in your own GitHub organization, then organize products, projects, teams and access through the approved native procedures.

## 1. Install All-in-One Workspace

Use an organization owner account and an interactive terminal. Before starting, set organization base repository permissions to **No permission** after reviewing any existing member access. Existing Workspace or legacy system repositories are not overwritten.

### Windows — PowerShell

```powershell
$p = Join-Path $env:TEMP ('aio-install-' + [guid]::NewGuid().ToString('N') + '.ps1'); Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/Zhivixa/All-in-One-Workspace/7e0ceb927ea969c0ee18383fd570a3d8e54402d1/installer/install.ps1' -OutFile $p -ErrorAction Stop; & $p
```

### Linux / Ubuntu / macOS — Bash

```bash
f="$(mktemp)" && curl -fsSL 'https://raw.githubusercontent.com/Zhivixa/All-in-One-Workspace/7e0ceb927ea969c0ee18383fd570a3d8e54402d1/installer/install.sh' -o "$f" && bash "$f"
```

The launcher checks Node.js 20+ and GitHub CLI 2.65+ and offers to install or update missing prerequisites after your approval. Git itself is not required for this installer. Bash requires curl for the initial download; if a package manager cannot provide a supported prerequisite version, install it from its official source before retrying.

**Installer questions and recommended choices**

| Question | Recommended choice |
| --- | --- |
| GitHub authentication and organization | Sign in with your own authorized GitHub owner account if prompted. Enter your organization login and verify its displayed identity. |
| Security mode | Standard (default); select Enhanced only if required and supported. |
| Initial products and projects | No (default). Keep the Workspace empty and add real business resources later using approved native operations. |
| Private Document Center | Yes (default) for empty company documentation, or No for only the one system repository. |
| Optional management modules | Core modules are included. Customize optional modules as needed, or enable them later. |
| Automation and CI/CD | GitHub-hosted by default; choose self-hosted if desired. CI/CD is asked only when that module is enabled. A dedicated VM and runner activation can wait. |
| Optional App setup | Skip if offered; the empty Workspace does not require privileged App automation. |
| Installation approval | Review the preview and enter the exact organization confirmation shown by the installer. |

**Result:** One private `aio-workspace-config` repository contains configuration, operational policies, templates, registry and management tools. It is restricted to trusted organization owners. Operational members use their assigned native repositories and Projects. No sample products, projects, tasks, tickets, users or teams are created by default. The optional Document Center is empty. No dedicated VM or application server is required. Previous source regressions passed; this candidate requires its own validation. Fresh installation and independent-user acceptance are not yet certified. If installation stops after creating resources, reconcile the reported receipts rather than reinstalling over them.

## 2. Set up and administer your organization

Use [Quick start](quick-start.md), [Access administration](access-administration.md), [Generation 2 operations](generation-2-operations.md) and [Runtime configuration](runtime-configuration.md). Verify the organization identity and actual access, review every provisioning or configuration preview, and apply only after required approvals. Existing installation, update and access contracts remain unchanged until their separation is validated.

No sample users, products or projects should be created without approval. Keep configuration private; do not broaden permissions to simplify setup.

## Reset a disposable test organization

Use the same installer, not ad hoc deletion commands. Windows: `./install.ps1 -Reset` previews; `./install.ps1 -Reset -Apply` requests an interactive owner-approved reset. Unix: `bash install.sh --reset` previews; `bash install.sh --reset --apply` requests approval. With no organization arguments the installer asks for the target and resolves its ID. Only disposable sandbox organizations are supported. The reset checks the exact installation receipt, registered repositories (including public test documentation), Projects, native identities and complete live inventory, rejects unrelated repositories or Projects, active runs or draft/unbound Project items, and requires the displayed digest. All sandbox teams are previewed with their native identities, membership, hierarchy and repository grants. Legacy unregistered teams require an additional explicit INCLUDE LEGACY TEAMS confirmation. Organization membership is preserved. Stop other writers and back up any needed data before approving. The organization is preserved; reviewed resources are permanently deleted, with child teams before parent teams and the configuration repository last. A local metadata journal is not a restorable backup. Stop on partial failure and reconcile the journal before retrying. After verified empty inventory, run the ordinary installer again. This is not a production migration or a certified live reset.

## Resume an interrupted Document Center setup

If the core installation is verified but the optional private Document Center was not created, use the same installer with `-ResumeDocumentCenter` (Windows) or `--resume-document-center` (Unix) to preview, then add `-Apply` or `--apply` to review and confirm creation. The existing installation identity and registry are verified. The operation refuses an existing registered center or an unregistered repository name collision; reconcile partial writes rather than reinstalling. The installer keeps document and product approval prompts in its own terminal. No reset or core reinstall is required.
