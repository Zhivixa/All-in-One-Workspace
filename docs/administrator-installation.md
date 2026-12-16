# Administrator Guide

Install an empty All-in-One Workspace in your own GitHub organization, then organize products, projects, teams and access through the approved native procedures.

## 1. Install All-in-One Workspace

Use an organization owner account and an interactive terminal. Before starting, set organization base repository permissions to **No permission** after reviewing any existing member access. Existing Workspace or legacy system repositories are not overwritten.

### Windows — PowerShell

```powershell
$p = Join-Path $env:TEMP ('aio-install-' + [guid]::NewGuid().ToString('N') + '.ps1'); Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/Zhivixa/All-in-One-Workspace/58ecf56f114810ecf8432b8fb53d29f18588bb19/installer/install.ps1' -OutFile $p -ErrorAction Stop; & $p
```

### Linux / Ubuntu / macOS — Bash

```bash
f="$(mktemp)" && curl -fsSL 'https://raw.githubusercontent.com/Zhivixa/All-in-One-Workspace/58ecf56f114810ecf8432b8fb53d29f18588bb19/installer/install.sh' -o "$f" && bash "$f"
```

The launcher checks Node.js 20+ and GitHub CLI 2.65+ and offers to install or update missing prerequisites after your approval. Git itself is not required for this installer. Bash requires curl for the initial download; if a package manager cannot provide a supported prerequisite version, install it from its official source before retrying.

**Installer questions and recommended choices**

| Question | Recommended choice |
| --- | --- |
| GitHub authentication and organization | Sign in with your own authorized GitHub owner account if prompted. Enter your organization login and verify its displayed identity. |
| Security mode | Standard (default); select Enhanced only if required and supported. |
| Initial products and projects | No (default). Keep the Workspace empty and add real business resources later using approved native operations. |
| Private Document Center | Yes (default) for empty company documentation, or No for only the two system repositories. |
| Optional management modules | Core modules are included. Customize optional modules as needed, or enable them later. |
| Automation and CI/CD | GitHub-hosted by default; choose self-hosted if desired. CI/CD is asked only when that module is enabled. A dedicated VM and runner activation can wait. |
| Optional App setup | Skip if offered; the empty Workspace does not require privileged App automation. |
| Installation approval | Review the preview and enter the exact organization confirmation shown by the installer. |

**Result:** Two private repositories, `aio-workspace-config` and `aio-workspace-ai-assistant`, containing reusable configuration, templates and the existing organization-local policy and guidance. The independent candidate installs only native configuration and organization policy, with no client package. The historical repository name is retained for compatibility. No sample products, projects, tasks, tickets, users or teams are created by default. The optional Document Center is empty. No dedicated VM or application server is required. Previous three-OS regressions passed; the independent candidate requires its own validation; fresh live installation and independent-user acceptance are not yet certified. If installation stops after creating resources, reconcile the reported receipts rather than reinstalling over them.

## 2. Set up and administer your organization

Use [Quick start](quick-start.md), [Access administration](access-administration.md), [Generation 2 operations](generation-2-operations.md) and [Runtime configuration](runtime-configuration.md). Verify the organization identity and actual access, review every provisioning or configuration preview, and apply only after required approvals. Existing installation, update and access contracts remain unchanged until their separation is validated.

No sample users, products or projects should be created without approval. Keep configuration private; do not broaden permissions to simplify setup.
