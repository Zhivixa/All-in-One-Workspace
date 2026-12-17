# Configuration-only installer — 0.4.0 release candidate

Start with the one-command [Administrator Guide](../docs/administrator-installation.md) and [runtime configuration](../docs/runtime-configuration.md). Run the reviewed immutable install.ps1 (Windows) or install.sh (Linux/macOS) without arguments. The launcher prompts for the owner/organization, Standard or Enhanced, optional modules, independent Automation and (if enabled) CI/CD runner. Approve exactly one private system repository; base repository permission must already be None.

**No VM yet?** Select Standard and GitHub-hosted, skip optional App activation, and use the local owner CLI for initial business provisioning. No paid plan feature is required for the Standard design. Existing legacy/system repositories stop installation; no automatic adoption, reset or migration. The legacy bootstrap is retained only for historical pilot support.

Preview with -Organization/-OrganizationId or --organization/--organization-id. Add -Apply/--apply only with interactive confirmation. No sample data or role grants. Self-hosted runner registration and VM setup are separate, optional steps. See [release readiness](../docs/installer-release-candidate.md) for actual test evidence and limitations.

Use the immutable launcher revision published in the Administrator Guide; never run a mutable branch download as a production installer. The candidate installs one protected organization configuration repository using pinned native Workspace assets.

See [Organization policy](../docs/independent-policy.md) for publication and member access.

## Answering installer questions

Every optional question states the effect of each choice and the exact result of pressing Enter without typing. Y means Yes, N means No; H means GitHub-hosted and S means Self-hosted for runner questions. Required names, numbered selections and exact approval phrases have no default. Enter alone does not approve a write. The default private Document Center is Yes; business setup, optional customization, runner verification and optional App setup default to No. The initial runner default is GitHub-hosted. Self-hosted registration can be finished later without reinstalling. Existing installations are not modified by downloading a new launcher.

## Reset a disposable test organization

Use the same installer, not ad hoc deletion commands. Windows: `./install.ps1 -Reset` previews; `./install.ps1 -Reset -Apply` requests an interactive owner-approved reset. Unix: `bash install.sh --reset` previews; `bash install.sh --reset --apply` requests approval. With no organization arguments the installer asks for the target and resolves its ID. Only disposable sandbox organizations are supported. The reset checks the exact installation receipt, registered repositories (including public test documentation), Projects, native identities and complete live inventory, rejects unrelated repositories or Projects, active runs or draft/unbound Project items, and requires the displayed digest. All sandbox teams are previewed with their native identities, membership, hierarchy and repository grants. Legacy unregistered teams require an additional explicit INCLUDE LEGACY TEAMS confirmation. Organization membership is preserved. Stop other writers and back up any needed data before approving. The organization is preserved; reviewed resources are permanently deleted, with child teams before parent teams and the configuration repository last. A local metadata journal is not a restorable backup. Stop on partial failure and reconcile the journal before retrying. After verified empty inventory, run the ordinary installer again. This is not a production migration or a certified live reset.

## Resume an interrupted Document Center setup

If the core installation is verified but the optional private Document Center was not created, use the same installer with `-ResumeDocumentCenter` (Windows) or `--resume-document-center` (Unix) to preview, then add `-Apply` or `--apply` to review and confirm creation. The existing installation identity and registry are verified. The operation refuses an existing registered center or an unregistered repository name collision; reconcile partial writes rather than reinstalling. The installer keeps document and product approval prompts in its own terminal. No reset or core reinstall is required.
