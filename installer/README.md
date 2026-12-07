# All-in-One Workspace Installer

Run one command from the [Administrator Installation Guide](../docs/administrator-installation.md#automated-installation-recommended). The Windows PowerShell or Bash launcher checks prerequisites, requests consent for package installation, fetches a pinned shared engine and starts interactive setup. ChatGPT is not required.

| File | Purpose |
| --- | --- |
| [install.ps1](install.ps1) | Windows PowerShell 5.1+ launcher; winget or official verified MSI fallback |
| [install.sh](install.sh) | Bash launcher; curl and supported package manager |
| [bootstrap.mjs](bootstrap.mjs) | Shared Node.js engine using GitHub CLI |
| [test-bootstrap.mjs](test-bootstrap.mjs) | 17 bootstrap policy tests |

**Advanced usage:** after authenticating GitHub CLI, run the launcher with explicit organization and ID for plan-only operation, or add apply and validation options. The PowerShell parameters are `-Organization`, `-OrganizationId`, `-SourceCommit`, `-Prefix`, `-ResumeRepositoryId`, `-Apply` and `-RunValidation`. Bash accepts `--organization`, `--organization-id`, `--source-commit`, `--prefix`, `--resume-repository-id`, `--apply` and `--run-validation`. No options starts the interactive wizard. The default source revision is pinned in the engine. Do not use the publisher organization as a test target.

Run local checks from this directory: `node test-bootstrap.mjs`. The 17 policy cases were checked in the authoring JavaScript runtime using a stand-in hash; real Node, shell, package installation, authentication and live API tests are still pending.

The current installer covers bootstrap only. It does not enable privileged credentials, create sample repositories, Projects or teams, or reset resources. No automatic adoption, destructive cleanup or forced updates. On 64-bit Windows, missing or unsuccessful winget installation falls back to the official Node.js or GitHub CLI MSI, verifies its published SHA-256 checksum, and checks the installed version. The fallback is not yet runtime-tested. If the OS, package installer or network prevents installation, resolve the reported error and rerun. Continue with the [Administrator guideline](../docs/administrator-installation.md) and [Repository provisioning](../docs/repository-provisioning.md).
