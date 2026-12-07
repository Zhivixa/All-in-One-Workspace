# Automated installation — bootstrap preview

Administrators run a reviewed PowerShell script on their own computer. No private publisher service or personal API token is pasted into ChatGPT. GitHub CLI handles browser sign-in. Use PowerShell 7.2+ and a current GitHub CLI. An active organization owner and the verified organization ID are required.

1. Review the [installer](install.ps1) and its pinned source commit. Save it locally. Use normal GitHub CLI authentication: `gh auth login --hostname github.com --web`. Review/authorize any requested scopes (repo, read:org, workflow); if missing, use `gh auth refresh --hostname github.com --scopes repo,read:org,workflow`. Organization SSO or OAuth restrictions may require separate approval.
2. Run the script without `-Apply` to inspect the source and target and review the proposed private repository names. No writes occur.
3. Rerun with `-Apply`, confirm the exact organization login and ID. It creates private company-config, copies the reviewed configuration, tools, examples and starter files, installs two manual workflows, and verifies Git blob hashes and the committed tree.
4. Optionally add `-RunValidation` to request the offline validation workflow. Inspect its actual results. The script does not treat dispatch as a pass.
5. If a bootstrap already exists, do not adopt it automatically. Review its native ID and use `-ResumeRepositoryId` only when confirmed; unexpected content causes a stop. This is a narrow bootstrap resume, not upgrade or full deployment reconciliation.

Example with fictional organization and ID (replace both):

```powershell
pwsh -File ./install.ps1 -Organization example-company -OrganizationId 123456789
pwsh -File ./install.ps1 -Organization example-company -OrganizationId 123456789 -Apply -RunValidation
```

This first installer is a bootstrap preview, not a full ten-step installation. Administrator access settings, App registration, secrets, live repository creation, Projects, teams, permission configuration, distribution, full reset, and acceptance testing remain later stages. It does not create sample repositories directly or change organization-wide settings. No automatic deletion or forced updates. Verify GitHub runner and API behavior in an isolated organization before production use. PowerShell runtime and live execution have not yet been tested.

Continue with [Repository provisioning](../docs/repository-provisioning.md) and the [Administrator guideline](../docs/administrator-installation.md).
