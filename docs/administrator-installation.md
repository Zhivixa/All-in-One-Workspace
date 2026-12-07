# Administrator Installation Guide

**Version:** Template 0.2.0 / Assistant 0.1.3 — Preview

Follow the steps in order for each company. Replace `<company>` with the company's GitHub organization login. Use a disposable organization and fictional records for the first test. Keep the public All-in-One Workspace repository separate from company configuration, data and credentials.

## Automated installation (recommended)

All-in-One Workspace Core is independent of ChatGPT. Install from a local shell using GitHub CLI and the shared bootstrap engine. ChatGPT and its GitHub connector are optional interfaces for the separately installed Assistant; they are not installer prerequisites.

**Current scope — bootstrap preview:** the installer verifies the organization owner, organization ID and pinned source revision, prepares a read-only plan, creates or verifies a private `company-config`, installs the reviewed configuration and two manual workflows, and checks committed file hashes. It can request the offline validation workflow. It does not yet complete all ten manual groups, create the sample repositories, configure App credentials, Projects or teams, change organization-wide security settings, or reset resources.

### Step 1 — Prepare and authenticate

| Environment | Requirements |
| --- | --- |
| Windows | PowerShell 7.2+, Node.js 20+, current GitHub CLI (`gh`) |
| Linux, Ubuntu, macOS and compatible Unix | Bash, Node.js 20+, current GitHub CLI, curl |

Use a currently supported Node.js LTS release. Confirm your GitHub account is an active owner of the target organization.

#### 1.1 Windows / PowerShell — verify prerequisites

Open PowerShell and run these commands individually:

```powershell
$PSVersionTable.PSVersion
Get-Command node, gh -ErrorAction SilentlyContinue
node --version
gh --version
```

| Check | Expected result |
| --- | --- |
| `$PSVersionTable.PSVersion` | PowerShell 7.2 or newer (not Windows PowerShell 5.1) |
| `Get-Command node, gh` | Both commands are found; their executable locations are displayed |
| `node --version` | A version beginning with v20 or higher, preferably a supported LTS release |
| `gh --version` | GitHub CLI version information; use a current release |

If a command is missing, or its version is below the requirement, install or update the corresponding component. If Windows Package Manager is available, use only the commands for missing components:

```powershell
winget install --id Microsoft.PowerShell --exact
winget install --id OpenJS.NodeJS.LTS --exact
winget install --id GitHub.cli --exact
```

For an already installed but outdated component, use `winget upgrade --id <package-id> --exact` with its corresponding package ID. Alternatively, use the official installers: [PowerShell](https://learn.microsoft.com/powershell/scripting/install/installing-powershell), [Node.js LTS](https://nodejs.org/en/download), and [GitHub CLI](https://cli.github.com/).

Close and reopen the terminal after installation so that PATH changes take effect. Open PowerShell 7 (`pwsh`) rather than Windows PowerShell 5.1. Repeat the four verification commands above. Continue only when both executables are found and all version checks pass.

#### 1.2 Linux / Ubuntu / macOS / Unix (Bash) — verify prerequisites

```bash
bash --version
command -v node gh curl
node --version
gh --version
curl --version
```

Install or update missing components using the appropriate package manager or the official download pages linked above. Use a supported Node.js LTS release meeting the minimum version. Repeat the checks before proceeding.

#### 1.3 Authenticate GitHub CLI (both shells)

```sh
gh auth login --hostname github.com --web
gh auth refresh --hostname github.com --scopes repo,read:org,workflow
gh auth status --hostname github.com
```

Complete browser authorization. The status command must confirm that you are logged in to github.com with the intended administrator account. Do not use token-display options. Review the authorization scopes in GitHub. Organization SSO or OAuth policies may require approval. Do not paste tokens into ChatGPT or use environment token overrides. Keep the authenticated administrator's machine secure.

### Step 2 — Download, review and run a read-only plan

Use the pinned installer revision below. Replace `YOUR-ORGANIZATION` with the intended organization login. Review the downloaded launcher and engine before executing them; do not pipe a remote script directly into a shell. The script checks the source repository identity, organization membership and numeric ID, and verifies source Git blob hashes.

**Windows / PowerShell**

```powershell
$org = 'YOUR-ORGANIZATION'
$orgId = gh api "orgs/$org" --jq '.id'
if ($LASTEXITCODE -ne 0) { throw 'Organization lookup failed' }
$rev = '556c91847d02ab6b058be008fd2d24054ae595d9'
$base = "https://raw.githubusercontent.com/Zhivixa/All-in-One-Workspace/$rev/installer"
New-Item -ItemType Directory -Force -Path ./aio-installer | Out-Null
Set-Location ./aio-installer
Invoke-WebRequest -Uri "$base/install.ps1" -OutFile install.ps1
Invoke-WebRequest -Uri "$base/bootstrap.mjs" -OutFile bootstrap.mjs
# Review both downloaded files before proceeding.
```

After review, verify the organization name and ID shown in the plan:

```powershell
pwsh -File ./install.ps1 -Organization $org -OrganizationId "$orgId" -SourceCommit $rev
```

**Linux / Ubuntu / macOS / Unix (Bash)**

```bash
org='YOUR-ORGANIZATION'
org_id="$(gh api "orgs/$org" --jq '.id')" || exit 1
rev='556c91847d02ab6b058be008fd2d24054ae595d9'
base="https://raw.githubusercontent.com/Zhivixa/All-in-One-Workspace/$rev/installer"
mkdir -p aio-installer && cd aio-installer || exit 1
curl --fail --location "$base/install.sh" --output install.sh || exit 1
curl --fail --location "$base/bootstrap.mjs" --output bootstrap.mjs || exit 1
# Review both downloaded files before proceeding.
```

After review:

```bash
bash ./install.sh --organization "$org" --organization-id "$org_id" --source-commit "$rev"
```

Both launchers use the same local engine. The plan does not change GitHub resources. Review the exact organization login and ID, source revision, visible repository inventory and proposed private repository names. Stop on unexpected targets, existing unbound repositories, or any error.

### Step 3 — Apply and verify

Run only the command for your shell, in the same terminal session after a successful plan.

**PowerShell**

```powershell
pwsh -File ./install.ps1 -Organization $org -OrganizationId "$orgId" -SourceCommit $rev -Apply -RunValidation
```

**Bash**

```bash
bash ./install.sh --organization "$org" --organization-id "$org_id" --source-commit "$rev" --apply --run-validation
```

Type the exact organization login and ID in the requested confirmation format. Keep the printed repository ID and commit. Open the private `company-config` repository, confirm its ownership and contents, then check Actions → Validate Company Template. Review actual test results; dispatch alone is not a pass.

If a bootstrap exists, verify its identity first and use `-ResumeRepositoryId <verified-id>` (PowerShell) or `--resume-repository-id <verified-id>` (Bash). The installer refuses drift or automatic adoption; resume is limited to the same reviewed bootstrap, not updates or full deployment. Never delete a resource to work around a failed check.

### Continue after automated bootstrap

Review manual steps 1.3, 2.2–2.4, 4.2 and 5.2–5.3 before enabling any App credentials. The bootstrap covers parts of groups 1, 2, 4 and 5; the remaining required core deployment, access review and acceptance steps still apply. Group 3 and Assistant distribution in group 10 are optional for core-only use. Complete Assistant-specific onboarding and acceptance only when choosing that interface. Do not mark unsupported or untested functions as passed.

The shared installer has 17 local test cases in [test-bootstrap.mjs](../installer/test-bootstrap.mjs). Shell runtime and real GitHub execution are not yet certified. Use an isolated test organization first. See [installer source and details](../installer/) and [Repository provisioning](repository-provisioning.md).

---

## Manual installation (alternative and troubleshooting)

The following original numbered administrator, user and acceptance groups remain the detailed reference. Use them when installing manually or completing stages not yet covered by the installer. No ChatGPT account is required for core setup; perform GitHub operations through GitHub UI, GitHub CLI or reviewed Actions. Assistant-specific steps apply only when that optional interface is selected.

## 1. Administrator setup

Perform these steps using an authorized organization owner account. Complete each step and confirm its result before proceeding. Menu availability may depend on the GitHub or ChatGPT plan.

Complete the numbered substeps within each group in order. Matching numbers identify the menu, action and expected result.

| Step | Title | Menu / Location | Configuration / Action | Purpose / Expected Result |
| ---: | --- | --- | --- | --- |
| 1 | **Organization setup** | **1.1** [GitHub Organizations](https://github.com/settings/organizations) → New organization<br><br>**1.2** Organization → People; Settings → General / Billing; organization inventory<br><br>**1.3** Organization → Settings → Member privileges → Base permissions | **1.1 Create or select organization** — Create an organization if one does not exist. Select the intended plan, complete registration and open the organization home page. If it already exists, use it instead of creating another.<br><br>**1.2 Verify ownership and scope** — Confirm that you are an owner, the organization login and plan are correct, and existing resources have been reviewed. Record the actual numeric organization ID using verified inventory or authorized API lookup; do not use an example ID.<br><br>**1.3 Set default access** — Review existing member access. For a new organization, select No permission and save. For an existing company, assess the impact before changing organization-wide defaults. Before saving, check that users of existing private repositories retain their required explicit permissions. | **1.1** One independent GitHub organization per company.<br><br>**1.2** Prevent deployment into the wrong organization or disruption of existing resources.<br><br>**1.3** Membership alone must not grant access to private company resources. |
| 2 | **Private configuration repository** | **2.1** [New repository](https://github.com/new)<br><br>**2.2** `company-config` → Settings → Collaborators and teams / Manage access<br><br>**2.3** `company-config` → Settings → Rules → Rulesets, or Branches<br><br>**2.4** `company-config` → Settings → Actions → General | **2.1 Create configuration repository** — Owner: `<company>`; Repository name: `company-config`; Description: Company configuration, deployment and administrative automation; Private; Add README: enabled; .gitignore and license: None unless required by the company. Click Create repository. If this repository already exists, inspect it and obtain approval before reuse. Open the repository after creation and confirm that the README exists on the default branch.<br><br>**2.2 Restrict repository access** — Review all direct users, teams and inherited permissions. Remove or reduce unnecessary Write, Maintain and Admin grants. Keep write access restricted to trusted administrators; ordinary users must not edit privileged workflow code.<br><br>**2.3 Protect workflow source** — Where supported, create an active rule targeting the default branch, restrict changes to trusted maintainers, block force pushes and deletion, and preserve a reviewed release path. Verify the rule. If the plan does not enforce private-repository protection, document the limitation and restrict all write-capable users and integrations to trusted administrators. Stop if safe isolation cannot be assured.<br><br>**2.4 Configure Actions permissions** — Enable only the required Actions. Under Workflow permissions, select Read repository contents and packages permissions. Leave Allow GitHub Actions to create and approve pull requests disabled. Save and review any inherited organization policy. | **2.1** One initialized private repository for configuration and automation.<br><br>**2.2** Only authorized maintainers can change automation.<br><br>**2.3** Protect code that will execute with company credentials. Do not assume public-repository protections are available on a private Free-plan repository.<br><br>**2.4** A read-only default token; grant more permissions only to reviewed jobs. |
| 3 | **Optional Assistant: GitHub connector and access** | **3.1** ChatGPT → Plugins → GitHub → Connect; GitHub authorization page<br><br>**3.2** Organization → Settings → Third-party access / Installed GitHub Apps (as applicable) | **3.1 Connect administrator account (Assistant only)** — Sign in with the administrator's own GitHub account. Complete normal authorization and approve the standard connector's required access. Do not create or paste a personal access token.<br><br>**3.2 Approve organization access** — Review the standard connector's installation or access request. Grant access to the intended private repository and approved company scope. In ChatGPT ask to inspect `<company>/company-config` and verify its actual repository ID and README. Verify the repository returned by the connector belongs to the intended organization; stop if the repository is missing or the owner does not match. | **3.1** Assistant uses the administrator's actual connected identity.<br><br>**3.2** Confirm connector visibility and correct organization scope before writing files. |
| 4 | **Template version and configuration** | **4.1** [All-in-One Workspace](https://github.com/Zhivixa/All-in-One-Workspace) → Code / Tags; `release.json`<br><br>**4.2** `company-config` → Code; [Template as Code](template-as-code.md) | **4.1 Select template version** — Review the Template and Assistant versions, compatibility notes and [delivery status](delivery-plan.md). Record the exact approved commit or available release tag. Do not blindly deploy a moving branch.<br><br>**4.2 Prepare company configuration** — Copy the reviewed `config/`, required `tools/`, fictional `examples/` and `starter/` assets. Create separate private company configuration, inventory and registry files from the examples. Replace fictional names and IDs with verified values; bind the existing `company-config` by its real ID. Choose private repository roles, products, project profiles and test names. Do not use fictional provisioning IDs for a real apply. | **4.1** Reproducible installation with known preview limitations.<br><br>**4.2** Company-specific configuration is independent of the public template and contains no secrets. |
| 5 | **Workflow installation and validation** | **5.1** `company-config` → Code → Add file, or authorized Assistant file tools<br><br>**5.2** `company-config` → Actions → Validate Company Template → Run workflow<br><br>**5.3** `company-config` → Code / Actions; [Repository provisioning](repository-provisioning.md) | **5.1 Install read-only validation** — Copy `starter/actions/validate-company-template.yml` to `.github/workflows/validate-company-template.yml`. Preserve the expected root-relative tools and example paths, review the pinned checkout dependency and commit the reviewed files. Open the Actions tab and confirm the validation workflow appears before attempting to run it.<br><br>**5.2 Run offline validation** — Choose the reviewed default branch and Run workflow. Open the run and inspect its jobs. The starter runs planner, issue-policy, repository-provisioner and execution-context tests and generates a fictional plan. Expect 21 + 17 + 10 + 16 checks to pass. A green workflow run must correspond to the reviewed commit; a skipped or missing test is not a pass.<br><br>**5.3 Prepare provisioning workflow** — Copy `starter/actions/provision-company-repositories.yml` into `.github/workflows/` in the private company-config repository. Copy `examples/deployment-repositories.example.json` to `config/deployment/repositories.json`, replace fictional organization and bootstrap IDs, and review isolated repository proposals. Run mode `plan` without credentials. **Starter implemented; live runner/API execution not yet certified.** Complete independent code/access review and actual offline runner tests before enabling credentials. | **5.1** Register a manual validation workflow that does not create resources or require credentials.<br><br>**5.2** Verify the installed code on an actual runner; offline success alone is not live deployment proof.<br><br>**5.3** Stop before enabling privileged credentials until this execution path is implemented, reviewed and tested. Native UI is the fallback if needed. |
| 6 | **GitHub App registration and installation** | **6.1** Organization → Settings → Developer settings → GitHub Apps → New GitHub App<br><br>**6.2** New GitHub App → Permissions / Repository permissions<br><br>**6.3** GitHub App settings → Install App → target organization → Install<br><br>**6.4** GitHub App settings → General / Private keys | **6.1 Register automation App** — GitHub App name: a unique company automation name; Homepage URL: `https://github.com/Zhivixa/All-in-One-Workspace`; Callback URL and Setup URL: blank if not required; Request user authorization during installation: unchecked; Webhook Active: unchecked.<br><br>**6.2 Set App permissions** — Administration: Read and write; Metadata: Read-only; other repository, organization and account permissions: No access initially. Under Where can this GitHub App be installed?, choose Only on this account. Click Create GitHub App.<br><br>**6.3 Install automation App** — Confirm the target organization. For a disposable repository-creation pilot, select All repositories only after explicit review of its broad administration scope. Verify the installation and permissions. Do not install the App on another company.<br><br>**6.4 Obtain App credentials** — Record the App ID (not the Client ID). Click Generate a private key and save the downloaded PEM file securely. Never send it to the Assistant. Generate credentials only after substep 5.3 is complete. | **6.1** Create an organization-owned automation identity separate from the standard ChatGPT connector.<br><br>**6.2** Minimum initial permissions for repository creation; Projects and Issues permissions require a separate review.<br><br>**6.3** Permit creation and verification in the approved organization only.<br><br>**6.4** Prepare short-lived installation-token authentication inside Actions. |
| 7 | **Actions variables and secrets** | **7.1** `company-config` → Settings → Secrets and variables → Actions → Variables → New repository variable<br><br>**7.2** Same page → Variables → New repository variable<br><br>**7.3** Same page → Secrets → New repository secret | **7.1 Set administrator variable** — Name: `COMPANY_PROVISION_ADMIN`; Value: the authorized administrator's exact GitHub login. Click Add variable. Use the name expected by the reviewed workflow.<br><br>**7.2 Set App ID variable** — Name: `COMPANY_PROVISION_APP_ID`; Value: numeric App ID from substep 6.4. Click Add variable.<br><br>**7.3 Store App private key** — Name: `COMPANY_PROVISION_APP_KEY`; Secret: complete PEM contents including header and footer. Click Add secret. Verify the secret name exists; do not print its value. Use repository-level storage, not public source or organization-level secrets unavailable to private repositories on GitHub Free. Confirm both repository variables and the secret name in the Actions settings; no credential value should appear in the repository or logs. | **7.1** Allow the workflow to enforce the approved administrator identity.<br><br>**7.2** Identify the dedicated GitHub App without exposing a secret.<br><br>**7.3** Secure credential storage accessible only to the reviewed execution path. |
| 8 | **Deployment and company structure** | **8.1** `company-config` → Actions → approved provisioning workflow → Run workflow<br><br>**8.2** Same provisioning workflow → Run workflow<br><br>**8.3** Organization → Projects; target repositories → Settings / Issues; [Company deployment](company-template-deployment.md) | **8.1 Review live plan** — After substep 5.3 and reviewed credential setup, run `inspect` with exact `confirm_organization`. Review metadata-only decisions and `approved_digest`. Independently verify inventory completeness, organization ID, bindings and private visibility. Review proposed Projects and teams separately. If a name collides or an existing ID differs, stop and resolve the issue.<br><br>**8.2 Apply approved repositories** — Select the same reviewed default-branch commit, `apply` mode, exact `confirm_organization` and reviewed `approved_digest`. Inspect run logs and verified repository receipts. Record actual IDs in the private registry. For a partial failure, reconcile verified IDs before retrying; do not automatically delete or adopt resources.<br><br>**8.3 Configure native company structure** — Apply reviewed role starters, issue forms, canonical labels and checklists. Create required organization Projects, fields, views and associations; record their actual IDs and verify every mapping. Use native GitHub UI where approved automation is unavailable. Do not represent a logical field or label as a verified native field. Keep a private record of the configured repositories, Projects and their native IDs; distinguish manually configured features from automated ones. | **8.1** Approve an explicit deployment plan before any creation.<br><br>**8.2** Create and verify only the approved private repositories.<br><br>**8.3** Establish the selected company structure and workflow profiles. Native Project automation remains pending. |
| 9 | **Teams and resource permissions** | **9.1** Organization → Teams → New team; People → Invite member<br><br>**9.2** Team → Repositories; repository → Settings → Manage access; Project → Settings → Manage access | **9.1 Create teams and invite users** — Create approved engineering, management and business/support teams. Invite the intended users through their own accounts. Keep administrative responsibility separate. Wait for accepted invitations before testing access.<br><br>**9.2 Assign resource permissions** — Grant only the repositories and Projects required by each role. Keep company-config and credentials administrator-only; restrict customer records; do not grant code access merely to enable management reports. See [Users and access](users-and-access.md). | **9.1** Establish independent user identities and role groups.<br><br>**9.2** Enforce role-based access through GitHub, not Assistant instructions alone. |
| 10 | **Assistant distribution and sign-off** | **10.1** Eligible managed workspace: Admin Console → Plugins → Add → Import marketplace; otherwise supported personal-account installation<br><br>**10.2** ChatGPT / GitHub Issues / Projects / Actions; Section 3 below | **10.1 Distribute Assistant (optional)** — Source: `https://github.com/Zhivixa/All-in-One-Workspace`; Path: blank; Branch/ref: reviewed main or pinned version. Review the import, enable the intended Assistant for approved users, and verify their access. For personal accounts, use a supported install/update method; public source is not itself a public ChatGPT listing. See [Installation and updates](installation-and-updates.md).<br><br>**10.2 Run acceptance and sign off** — Use separate engineering, management and support accounts. Record actual results, evidence links, version and limitations. Complete negative and update tests before approving use. Repeat tests after significant changes; rotate credentials and revoke access when needed. | **10.1** Deliver a compatible Assistant without exposing company credentials.<br><br>**10.2** Confirm readiness before operational use; no automatic migration from another system. |

**Security rule:** Only administrators configure credentials. Never place a token or private key in ChatGPT, source files, issue bodies, logs or the public distribution repository. A privileged Action must independently verify the actual caller, target, operation and authorization; if it cannot, deny the operation or use an administrator-approved native path.

## 2. Ordinary user onboarding

These steps apply equally to engineering, management and business/support. No personal API token, App private key, Actions secret, CLI, custom MCP or additional server configuration is required for supported routine work.

Complete the numbered substeps within each group in order. Matching numbers identify the menu, action and expected result.

| Step | Title | Menu / Location | Configuration / Action | Purpose / Expected Result |
| ---: | --- | --- | --- | --- |
| 1 | **Account and company access** | **1.1** GitHub → invitation email or organization invitation page<br><br>**1.2** ChatGPT web, desktop or mobile<br><br>**1.3** ChatGPT → Plugins → GitHub → Connect | **1.1 Accept company invitation** — Sign in to your own GitHub account. Accept the invitation to the intended company. Confirm your organization membership; ask the administrator to assign the required team if missing.<br><br>**1.2 Sign in to ChatGPT** — Use your own ChatGPT account. Select the company workspace if one is provided; otherwise use the supported personal-account setup. Never share the administrator's account.<br><br>**1.3 Connect standard GitHub plugin** — Select the official GitHub plugin, sign in with your own GitHub account and complete the normal authorization screen. Request company approval if GitHub requires it. | **1.1** Your own authorized company identity.<br><br>**1.2** Independent conversation and account access.<br><br>**1.3** Connection limited to your actual GitHub permissions. |
| 2 | **Assistant installation and company selection** | **2.1** ChatGPT → Plugins → All-in-One Workspace Assistant<br><br>**2.2** New ChatGPT conversation → select the Assistant and GitHub plugin | **2.1 Install or select Assistant** — Select the company-distributed or supported installed release. Confirm the expected version with your administrator. If unavailable, request the supported installation method rather than configuring a new integration.<br><br>**2.2 Select company scope** — Ask: “Inspect my authorized repositories in `<company>` without making changes.” Verify the company name and repository list. If information is missing, ask the administrator to check permissions. If more than one organization is visible, explicitly name the intended organization before making changes. | **2.1** Apply the approved template instructions and business rules.<br><br>**2.2** Prevent accidental work in another organization. |
| 3 | **First task and verification** | **3.1** Same ChatGPT conversation<br><br>**3.2** Assistant response → linked GitHub Issue / repository / Project | **3.1 Perform first task** — Request one task appropriate to your role, for example create a fictional support ticket, list assigned engineering issues or summarize authorized project progress. Confirm required details and any proposed change.<br><br>**3.2 Verify result and report problems** — Open the returned record, confirm the change or report matches the request, and report missing access or unsupported operations. Do not provide a token or use a colleague's account as a workaround. | **3.1** Verify that normal work succeeds without any extra credentials.<br><br>**3.2** Confirm actual execution and preserve security boundaries. |

## 3. Acceptance checklist

Use fictional data in an isolated company. For every row record **Pass, Fail or Blocked**, the tested account/role, device where relevant, date, and GitHub or ChatGPT evidence. A native UI fallback is not a pass for a chat-only requirement.

Record each numbered subtest separately, then mark the group Pass only if all mandatory subtests pass.

| Step | Test | Menu / Location | Procedure | Expected Result |
| ---: | --- | --- | --- | --- |
| 1 | **Source and offline validation** | **1.1** Public All-in-One Workspace → Code; private company-config<br><br>**1.2** company-config → Actions → Validate Company Template | **1.1 Source and version** — Compare the deployed files and recorded versions with the approved source commit. Review the private company manifest and confirm that no fictional IDs or real credentials are in committed configuration.<br><br>**1.2 Offline validation** — Run the approved validation and repository-provisioner mock checks on the actual execution environment. Inspect each job result. | **1.1** Compatible version and correct target; no leaked secrets.<br><br>**1.2** 64 passing checks; no resource changes. |
| 2 | **Repository provisioning and repeatability** | **2.1** company-config → Actions → approved plan workflow<br><br>**2.2** Approved apply workflow → job summary; Organization → Repositories<br><br>**2.3** Registry / repositories / provisioning workflow | **2.1 Deployment plan** — Generate a plan against the actual target inventory. Compare proposed creates and existing bindings with the approved company catalog.<br><br>**2.2 Repository creation** — Apply the approved plan in the isolated organization. Compare every created repository, ID, owner, visibility and initial files with the manifest.<br><br>**2.3 Repeat and rename safety** — Rerun the plan using verified bindings. Test an approved disposable rename and a conflicting unbound name. Use only disposable resources for collision and rename tests; restore the approved configuration after the test. | **2.1** Correct organization and private resources; unresolved conflicts block apply.<br><br>**2.2** All required repositories are private, initialized and registered.<br><br>**2.3** No duplicates, blind adoption or recreation; ID drift is reported. |
| 3 | **Company and Project structure** | **3.1** Organization → Repositories / Teams; company catalog<br><br>**3.2** Organization → Projects → Settings / Views | **3.1 Company structure** — Verify the 11 defined repository roles using approved sample components, two sample products, shared component associations and team access. Mark unused optional roles explicitly.<br><br>**3.2 Projects and workflow profiles** — Verify all six workflow profiles: software, operations, support, epic, hardware and manufacturing; include portfolio/reporting if configured. Confirm allowed repositories, item membership and initial/terminal stages. | **3.1** The catalog matches actual resources and relationships.<br><br>**3.2** Correct native Projects or documented fallback; no cross-workflow stage authority. |
| 4 | **Work item configuration** | **4.1** Repositories → Issues → New issue; Assistant<br><br>**4.2** Projects → Settings → Fields; project views<br><br>**4.3** Issues → New issue; issue descriptions | **4.1 Work item types** — Create fictional examples covering all 12 logical types. Verify permitted role/type combinations and reject an incompatible type.<br><br>**4.2 Fields and views** — Check all 8 documented fields and 11 views against the template. Verify names, field types, option IDs, filters and grouping. Keep customer names and email in restricted support data.<br><br>**4.3 Forms and checklists** — Open all 6 issue forms, submit sample records and verify required fields. Apply the 5 defined checklist types to appropriate test work. | **4.1** Correct type and workflow classification without duplicates.<br><br>**4.2** Each native capability verified or explicitly recorded as fallback/unsupported.<br><br>**4.3** Correct inputs and completion requirements; no unintended public customer data. |
| 5 | **Engineering and production workflows** | **5.1** Assistant → sample software Issues / PRs / Project<br><br>**5.2** Assistant → hardware/manufacturing Issues / Projects | **5.1 Engineering lifecycle** — Create or find an issue, update its description and assignment, move through approved stages, reject completion without evidence, test review failure and reopen with a reason. Verify the issue and any projected Project Status.<br><br>**5.2 Hardware and manufacturing** — Exercise design review, prototype/testing and production/quality-control paths. Test rejected review and rework before completion. | **5.1** Valid state transitions, preserved unrelated data and verified closure/reopening.<br><br>**5.2** Correct workflow-specific rules and required evidence. |
| 6 | **Planning, support and reporting** | **6.1** Assistant → product planning / Epic / Portfolio Projects<br><br>**6.2** Assistant → restricted support repository<br><br>**6.3** Assistant → documentation / portfolio / Issues | **6.1 Product planning and relationships** — Link sample epic, child work, milestone and release planning records. Associate one component with two products and one issue with authorized multiple Projects.<br><br>**6.2 Support lifecycle** — Create a fictional ticket, request customer response, escalate to engineering using sanitized information, record resolution and customer confirmation, close and reopen as permitted.<br><br>**6.3 Documentation and reporting** — Create and update a sample guide, retrieve it, request overdue-work and product-progress reports, then compare counts and links with actual authorized records. | **6.1** Stable IDs and correct relationships; no duplicate issue counting or unintended permissions.<br><br>**6.2** Original ticket retained; sensitive details stay restricted; correct lifecycle.<br><br>**6.3** Accurate reporting and documents; no private code or customer disclosure. |
| 7 | **Automation and authorization** | **7.1** ChatGPT → actual connector operation; GitHub → Actions runs / Project item<br><br>**7.2** Separate ordinary account → Assistant / reviewed Action request path | **7.1 Automation event and readback** — Perform an authorized operation intended to trigger a reviewed fixed Action. Inspect the actual event actor, scope, job outcome and correlated readback. Test duplicate events and stale updates. Record the actual workflow run link and the corresponding Issue or Project item; do not treat a queued run as a successful update.<br><br>**7.2 Unauthorized automation** — Attempt an admin-only operation, cross-company request, unverified actor request and out-of-scope Project or repository update using fictional targets. | **7.1** Trusted provenance, idempotent execution and verified outcome. Blocked if no safe trigger or readback exists.<br><br>**7.2** Requests denied; no privilege elevation, secret exposure or cross-company mutation. |
| 8 | **Role permissions and revocation** | **8.1** Three separate ordinary accounts → ChatGPT / GitHub<br><br>**8.2** Organization → People / Teams / repository access | **8.1 Independent role permissions** — For engineering, management and support, test allowed actions and access denial to restricted repositories, data and administrative operations. Compare actual GitHub access with expected team permissions.<br><br>**8.2 Revocation** — Remove a disposable test account's relevant access. From that account, attempt a new read/write request and any approved Action request. | **8.1** Every role works under its own identity; Assistant cannot bypass denied access.<br><br>**8.2** Revoked access is denied; no continuing privileged execution. |
| 9 | **Distribution, independence and updates** | **9.1** ChatGPT web / desktop and mobile; eligible Marketplace or supported personal install<br><br>**9.2** Second disposable organization and its company-config<br><br>**9.3** All-in-One Workspace → approved version; company configuration / Marketplace | **9.1 Assistant distribution and devices** — Use the intended release from independent accounts. Repeat a representative role task on each supported client using only normal GitHub sign-in. Check the Assistant is actually available. Record the version used on each device and the result for each tested role.<br><br>**9.2 Independent company installation** — Repeat approved setup with different organization and resource IDs, identical sample names and separate credentials. Verify first company remains unchanged.<br><br>**9.3 Version update and rollback** — Review a compatible update, sync or install the Assistant, validate template changes in a dry-run and verify existing company data/IDs. Revert to the previous approved version in the test environment. | **9.1** No per-user tokens or CLI; unsupported plans, devices or install paths explicitly identified.<br><br>**9.2** Independent company configuration and data; no cross-company access or shared runtime secrets.<br><br>**9.3** Controlled update and recovery without overwriting company records. |
| 10 | **Final acceptance** | **10.1** [Delivery plan](delivery-plan.md); recorded test evidence | **10.1 Final acceptance** — Review all results, native vs fallback coverage, Free-plan limits, security failures, and maintenance effort. Resolve failures or mark blocked requirements. Obtain administrator approval before production use or migration. Do not approve production use while a mandatory requirement remains failed or blocked. | **10.1** Documented sign-off only when required gates pass; no unsupported feature presented as complete. |

**Preview status:** Offline planner, issue policy, repository-provisioner and execution-context checks passed in the authoring runtime across preview development (64 total; actual runner execution pending). Actual GitHub runner execution, live provisioning, native Projects automation, privileged event triggers and independent-user/device tests remain unverified. The standard GitHub connector does not expose general workflow dispatch; administrator manual execution is the fallback. Do not enable privileged credentials before the reviewed execution path is ready.

## References

- [Repository provisioning](repository-provisioning.md) · [Security](automation-and-security.md) · [Company deployment](company-template-deployment.md) · [Users and access](users-and-access.md) · [Delivery plan](delivery-plan.md) · [Installation and updates](installation-and-updates.md)
- [GitHub App registration and permissions](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app) · [Install an App](https://docs.github.com/en/apps/using-github-apps/installing-your-own-github-app) · [Private keys](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/managing-private-keys-for-github-apps)
- [Actions variables](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables) · [Actions secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets) · [Marketplace import and sync](https://help.openai.com/en/articles/20001504-importing-and-syncing-plugin-marketplaces-from-github)
