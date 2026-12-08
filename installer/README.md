# Configuration-only installer — generation 2 candidate

Generation 2 candidate: the default launchers now target configuration-only installation. The new source bundle creates exactly two private system repositories, no operational resources, and an empty registry. Automatic dedicated/shared allocation and universal product planning are implemented as pure plans. The organization-owned Assistant package is copied into its own repository. Daily read-only release detection and update-policy decisions are implemented; secure apply/rollback and native generic provisioning, App activation/routing and migration remain pending. Marketplace and automatic installed-plugin/device synchronization are excluded. No current Sandbox resources, existing App, installed plugin or main branch were changed. CI and live generation 2 installation are not yet verified.

- Default: run install.ps1 on Windows or install.sh on Linux/macOS with no arguments and confirm the verified organization login/ID. Preview using -Organization/-OrganizationId (PowerShell) or --organization/--organization-id (Bash); add -Apply/--apply only with interactive confirmation.
- Only aio-workspace-config and aio-workspace-ai-assistant are created. Existing system or legacy names stop installation without automatic adoption; partial creation requires explicit reconciliation of the printed IDs. Organization base repository permission must already be None; no access settings are silently changed.
- The separate bootstrap.mjs is retained for historical pilot verification; it is not the default installer. Do not use its sample deployment/reset flags with the new launcher.
- Do not run against the current populated Sandbox. Native generation 2 acceptance requires an explicitly approved migration or empty target.
- See [ADR-002](../docs/adr-002-configuration-only-installation.md) and [installation and updates](../docs/installation-and-updates.md).

