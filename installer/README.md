# All-in-One Workspace Installer

Independent local installation for Windows (PowerShell) and Linux, Ubuntu, macOS and compatible Unix (Bash). No ChatGPT account, plugin, custom MCP or hosted installer is required.

**Start here:** [Administrator Installation Guide — Automated installation](../docs/administrator-installation.md#automated-installation-recommended). It contains the complete prerequisites, pinned download commands, read-only plan, apply and verification instructions for both shells. The existing manual instructions remain available below the automated guide.

| File | Purpose |
| --- | --- |
| [install.ps1](install.ps1) | PowerShell launcher |
| [install.sh](install.sh) | Bash launcher |
| [bootstrap.mjs](bootstrap.mjs) | Shared Node.js 20+ engine using GitHub CLI |
| [test-bootstrap.mjs](test-bootstrap.mjs) | 17 local bootstrap tests |

Run local checks from this directory: `node test-bootstrap.mjs`.

The current installer is a bootstrap preview. It creates or verifies private company-config, copies reviewed source files, installs two manual workflows, and optionally requests offline validation. All writes require explicit confirmation of the organization and ID. No App credentials, live sample-repository provisioning, Projects, teams, full reset, or Assistant installation yet. The installer is not an upgrade tool; it rejects unbound collisions and existing content drift. Both shell launchers and the live GitHub API path still require execution testing. Use [Repository provisioning](../docs/repository-provisioning.md) for later stages only after review and successful validation.
