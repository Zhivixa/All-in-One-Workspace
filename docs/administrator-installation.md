# Administrator Installation Guide

**Version:** Template 0.2.0 / Assistant 0.1.1 — Preview

Perform the following setup once per company. Replace `<company>` with the target GitHub organization. Keep all company credentials and deployment data in its private repositories.

## 1. Administrator setup

| Step | Title | Menu / Location | Configuration / Action | Purpose |
| ---: | --- | --- | --- | --- |
| 1 | Organization | [GitHub Organizations](https://github.com/settings/organizations) → New organization, or select existing | Verify owner, organization ID and plan. Settings → Member privileges → Base permissions: No permission (review existing access first). | Establish an independent company and least-privilege access. |
| 2 | Configuration repository | [New repository](https://github.com/new) | Owner: `<company>`; name: `company-config`; visibility: Private; Add README: enabled. | Create the initial private deployment and automation repository. |
| 3 | GitHub connector | ChatGPT → Plugins → GitHub → Connect; GitHub organization → Settings → Installed GitHub Apps | Authorize the standard connector for the intended organization and repositories. Verify that `company-config` is accessible. | Enable Assistant access using the administrator's normal GitHub identity. |
| 4 | Protect automation | `company-config` → Settings → Collaborators and teams; Rules → Rulesets; Actions → General | Limit write access to trusted administrators; protect the default branch and workflow code; prevent unauthorized changes; default workflow permissions: Read-only. | Protect privileged execution and credentials. |
| 5 | Install deployment files | `company-config` → Code; Actions | Copy reviewed, compatible template files and company-specific manifest. Install the validation workflow and approved provisioning workflow under `.github/workflows/`. **Provisioning workflow is pending implementation in this preview.** | Prepare a private, company-owned execution path before adding credentials. |
| 6 | Create GitHub App | Organization → Settings → Developer settings → GitHub Apps → New GitHub App | Name: unique company automation name; Homepage: [Master-Template](https://github.com/Zhivixa/Master-Template); Webhook: disabled; user authorization during installation: disabled; installation scope: Only on this account. Repository permissions: Administration — Read and write; Metadata — Read-only; others — No access initially. | Authorize repository provisioning without personal API tokens. |
| 7 | Install App | GitHub App → Install App → select target organization | For the isolated repository-creation test, select All repositories only after reviewing its broad scope. Do not install on other organizations. | Allow creation and verification of private repositories in the target company. |
| 8 | Configure credentials | GitHub App → General → App ID / Generate a private key; `company-config` → Settings → Secrets and variables → Actions | Variables: `COMPANY_PROVISION_ADMIN` = administrator GitHub login; `COMPANY_PROVISION_APP_ID` = App ID. Repository secret: `COMPANY_PROVISION_APP_KEY` = private key contents. Use these names in the reviewed provisioning workflow. | Allow short-lived installation tokens inside protected Actions only. |
| 9 | Install Assistant | ChatGPT → Plugins; eligible managed workspace: Admin Console → Plugins → Add → Import marketplace | Marketplace source: `https://github.com/Zhivixa/Master-Template`; select reviewed branch or pinned version. For personal accounts use a supported installation path. See [Installation and updates](installation-and-updates.md). | Make the versioned Assistant available to authorized users. |
| 10 | Validate and deploy | `company-config` → Actions → approved workflow → Run workflow | Run offline validation and review the deployment plan first. Verify target ID, existing resources and proposed private repository names. Apply only approved changes after the workflow is implemented and tested. Record actual resource IDs. | Deploy without overwriting, adopting or duplicating existing resources. |
| 11 | Configure users | Organization → People / Teams; repositories and Projects → Settings / Manage access | Invite users and grant least-privilege engineering, management and business/support access. Keep automation credentials restricted. | Establish independent user permissions. |
| 12 | Verify deployment | ChatGPT + standard GitHub plugin + Assistant; GitHub Issues / Projects / Actions | Execute the acceptance checks below. Use native UI or administrator fallback for unavailable operations. | Confirm the deployment works before production use. |

**Credential rule:** Administrators alone configure and rotate credentials. Never place private keys or tokens in ChatGPT messages, source files, issues, logs or the public distribution repository.

## 2. Ordinary user onboarding

| Step | Title | Menu / Location | Action | Purpose |
| ---: | --- | --- | --- | --- |
| 1 | Sign in | ChatGPT | Use the user's own account. | Independent identity. |
| 2 | Connect GitHub | ChatGPT → Plugins → GitHub → Connect | Sign in with the user's own GitHub account and complete normal authorization. | Access company resources under the user's actual permissions. |
| 3 | Select Assistant | ChatGPT → Plugins | Install or select Master Company Assistant AI through the supported distribution method. | Apply company workflow and business rules. |
| 4 | Start working | ChatGPT conversation | Identify the company and request an authorized task. | Work without additional API tokens, secrets, CLI or custom MCP setup. |

## 3. Acceptance checklist

| Step | Test | Location | Expected result |
| ---: | --- | --- | --- |
| 1 | Repository provisioning | Actions / Repositories | Private repositories created and verified; reruns do not duplicate resources. |
| 2 | Template structure | GitHub Projects / Issues | Validate 11 repository roles, 6 workflows, 12 types, 8 fields, 11 views, 6 forms and 5 checklists; distinguish native features from fallbacks. |
| 3 | Work lifecycle | Assistant / Issues / Projects | Sample issue creation, stage transitions, relationships, support escalation and reports work with fictional data. |
| 4 | Role and security | Separate engineering, management and support accounts | Authorized operations succeed; unauthorized access and unverified elevated requests are denied; revoked users lose access. |
| 5 | Device and distribution | ChatGPT mobile and desktop/web | Users obtain the Assistant and use normal GitHub sign-in only; no per-user credentials. |
| 6 | Independence and updates | Company configuration / Marketplace | Company data and credentials remain isolated; version updates are reviewed and do not overwrite company data. |

**Preview limitation:** Offline tests have passed, but live repository/Project provisioning, privileged Action triggers and separate-account/device acceptance are not yet certified. The standard connector does not expose general workflow dispatch. Initial approved Actions require administrator execution through GitHub UI; do not claim chat-only operation until verified.

Related: [Repository provisioning](repository-provisioning.md) · [Security](automation-and-security.md) · [Delivery plan](delivery-plan.md) · [Installation and updates](installation-and-updates.md).
