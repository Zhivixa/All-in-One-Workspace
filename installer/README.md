# Configuration-only installer — 0.4.0 release candidate

Start with the one-command [Administrator Guide](../docs/administrator-installation.md) and [runtime configuration](../docs/runtime-configuration.md). Run the reviewed immutable install.ps1 (Windows) or install.sh (Linux/macOS) without arguments. The launcher prompts for the owner/organization, Standard or Enhanced, optional modules, independent Automation and (if enabled) CI/CD runner. Approve exactly one private system repository; base repository permission must already be None.

**No VM yet?** Select Standard and GitHub-hosted, skip optional App activation, and use the local owner CLI for initial business provisioning. No paid plan feature is required for the Standard design. Existing legacy/system repositories stop installation; no automatic adoption, reset or migration. The legacy bootstrap is retained only for historical pilot support.

Preview with -Organization/-OrganizationId or --organization/--organization-id. Add -Apply/--apply only with interactive confirmation. No sample data or role grants. Self-hosted runner registration and VM setup are separate, optional steps. See [release readiness](../docs/installer-release-candidate.md) for actual test evidence and limitations.

Use the immutable launcher revision published in the Administrator Guide; never run a mutable branch download as a production installer. The candidate installs one protected organization configuration repository using pinned native Workspace assets.

See [Organization policy](../docs/independent-policy.md) for publication and member access.

## Answering installer questions

Every optional question states the effect of each choice and the exact result of pressing Enter without typing. Y means Yes, N means No; H means GitHub-hosted and S means Self-hosted for runner questions. Required names, numbered selections and exact approval phrases have no default. Enter alone does not approve a write. The default private Document Center is Yes; business setup, optional customization, runner verification and optional App setup default to No. The initial runner default is GitHub-hosted. Self-hosted registration can be finished later without reinstalling. Existing installations are not modified by downloading a new launcher.
