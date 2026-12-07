# All-in-One Workspace Template — native template composition and deployment

Status: proposed deployment design; no native resources have been created by this document. Research baseline: GitHub official documentation reviewed 2026-12-07.

## 1. Native capabilities and boundaries

GitHub documents creation of an organization from scratch, repository templates, organization Project templates, issue/PR templates and organization workflow templates. No documented native full-Organization template equivalent to ClickUp's complete Space template was found. A workspace template is therefore a versioned composition of native templates plus an explicit provisioning/validation procedure, not a new GitHub object.

| Native mechanism | Copies / provides | Not automatically copied / limitations |
|---|---|---|
| Repository Template | Files and directory structure, default branch or optionally all branches; new independent history starting with one commit | Do not assume issues, PRs, releases, secrets, permissions, labels, settings, rulesets, or Projects are copied. Provision and verify separately. |
| Project Template / Copy | Views, custom fields, optionally draft items and their values, configured workflows other than auto-add, Insights | Actual issue/PR items, collaborators and team/repository links are not copied. Rebind auto-add, access and memberships. Native template discovery is organization-scoped. Cross-owner copy eligibility must be tested. |
| Issue Form / Markdown | YAML form or Markdown issue template in .github/ISSUE_TEMPLATE | Does not automatically populate every custom field. No native reusable checklist object equivalent; include Markdown task lists. |
| Organization .github defaults | Default community files and issue templates for applicable repos | Visibility and eligibility rules apply; verify in private repos, otherwise copy starter files locally. |
| Organization workflow templates | .github/workflow-templates workflow starters | Not an automatically installed execution service; permissions, secrets, runner and activation are separate. |
| Organization | Created by authorized owner in GitHub UI | No documented full-company clone/install button. Membership, billing, permissions and credentials require explicit owner setup. |

## 2. Package composition

The central Zhivixa source contains the generic, versioned business configuration, documentation, starter assets and eventual fixed provisioning Actions. Do not confuse the source directory with a GitHub-native template repository (the latter is a repository-level setting). Do not create a separate organization just to represent a product.

```mermaid
flowchart TD
  Z["Zhivixa: versioned Workspace Package"] --> C["Company schema and product catalog"]
  Z --> R["Repository template assets"]
  Z --> P["Six Project workflow definitions"]
  Z --> I["Issue forms and checklist content"]
  Z --> D["Document Center and Assistant source"]
  Z --> A["Optional approved provisioning Actions"]
  O["Target Organization: owner creates or selects"] --> B["Admin bootstrap"]
  C --> B
  R --> B
  P --> B
  I --> B
  D --> B
  A --> B
  B --> V["Validate target plan, identity, scope and drift"]
  V --> H["Independent company installation"]
```

A future package release should include repository roles (documentation, product planning, components, support and operations), six workflow profiles, 12 logical work types, eight documented field definitions, 11 views, six issue forms, five checklist equivalents, roles/permissions, product catalog, generic guides and skills-only assistant. Existing starter assets are partial; exact native settings, labels, Project template artifacts and Actions remain to implement.

The [v0.2.0 offline package](template-as-code.md) adds role definitions, product catalog, sample inventory and registry, and a dry-run planner. Native template registration, live inventory and apply remain pending.

## 3. Proposed installation experience

1. Company owner creates or selects a target GitHub Organization, connects standard GitHub plugin to the user's ChatGPT account, and selects the desired master version. Verify plan, permissions and target; no source-org credentials or live data copied.
2. Bootstrap a private company configuration repository from a repository template or import reviewed starter files. Supply company name and actual product catalog; distinguish essential shared repos from optional product components. Use semantic keys, no fixed source IDs.
3. Produce a dry-run inventory and deployment plan: create only missing approved repositories, teams/roles, labels/types, projects/fields/views and docs; identify conflicts and unsupported native features. Ask the owner to approve impact. Do not silently apply over existing production resources.
4. Initial implementation may require native UI steps for repo/project creation. Target a native GitHub Actions workflow with fixed, allowlisted operations and administrator-authorized GitHub REST/GraphQL access. Owner can launch a reviewed workflow via native Run workflow when direct dispatch is unavailable; an ordinary user does not need API tokens, CLI or extra MCP. Avoid arbitrary API relays.
5. Resolve newly created Organization, Repository, Project, Project Item, Field and Option IDs; build a per-company deployment registry. Rebind project membership, links, auto-add, scoped permissions and any automation. Native API coverage, cross-owner copy, triggers and workflow auth need validation. If direct cross-organization project copy is unavailable, reconstruct supported configuration inside target and document unsupported manual UI setup.
6. Validate six workflows, logical fields/types/views, no real tasks or customer data, permissions by role, documentation links/assets, idempotence, no cross-org mutation and independent Assistant onboarding. Record per-object Pass/Fail/Not verified and installed version. No one-click or zero-config claim until end-to-end POC passes.
7. Install Assistant separately through supported ChatGPT private-plugin mechanism if eligible, using only standard GitHub plugin for end-user actions. Source package and deployed organization do not auto-install the ChatGPT plugin. Existing company instances are independent snapshots; upgrades require explicit version review and approved migration, not live synchronization.

## 4. Automation choices and boundaries

| Operation | First choice | Fallback |
|---|---|---|
| Create Organization / choose billing | Owner UI | No unattended organization creation assumed |
| Create repo from template | Native template UI | Approved REST generation via administrator workflow |
| Create Project | Target-native template/copy UI | Fixed REST/GraphQL API operations if verified |
| Configure Project fields and views | Native copy / UI | Supported API operations; test coverage |
| Configure auto-add, links, teams and access | Explicit target setup | Approved native Actions where supported |
| Create and update Issues | Standard ChatGPT GitHub plugin | Native UI |
| Project item stage projection | Native Project automation if adequate | Allowlisted Actions with verified event identity and scoped credential |
| Install assistant | User-authorized private plugin | Guide in chat; report eligibility restrictions |

Official REST endpoints for projects, fields, items and views and GraphQL create/copy operations are documented; API availability is not equivalent to tool availability in ChatGPT. The standard connector inspected in this project has no direct arbitrary GraphQL tool, project management or repository creation action. Never extract its token. No custom or self-hosted MCP, middleware, external DB, mandatory OpenAI API, or additional end-user tokens. Admin bootstrap credentials may be required for organization Projects; use least-privilege GitHub App installation or other approved method, protected secrets and verified actor identity. See [automation security](automation-and-security.md).

## 5. Release validation and independence

Validate clean target Organization on GitHub Free, including a second independent organization, same-name products/fields, access controls, template generation, native vs reconstructed settings, rerun without duplication, and upgrade/rollback plan. Test whether copy preserves view settings, auto-add and native field behavior; no assumptions about private template access or cross-org copy. Exclude internal planning, source IDs, customer data, credentials, sample tasks and execution histories. Do not activate privileged Actions before review. Keep current ClickUp deployment until functional parity and usability have been demonstrated.

## 6. Official references

- [Creating an organization from scratch](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/creating-a-new-organization-from-scratch)
- [Creating a template repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-template-repository)
- [Creating a repository from a template](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)
- [Managing Project templates in an organization](https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-your-project/managing-project-templates-in-your-organization)
- [Copying an existing Project](https://docs.github.com/en/issues/planning-and-tracking-with-projects/creating-projects/copying-an-existing-project)
- [Issue form syntax](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms)
- [Creating workflow templates](https://docs.github.com/en/actions/how-tos/reuse-automations/create-workflow-templates)
- [Projects REST API](https://docs.github.com/en/rest/projects)
- [Projects GraphQL API](https://docs.github.com/en/graphql/reference/projects)
- [Automating Projects using Actions](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/automating-projects-using-actions)

## Administrator-only setup and ordinary-user access

Company administrators own installation, configuration, credentials, permissions and maintenance. Every ordinary user (engineering, management, business/support) uses their own ChatGPT account, installs or receives All-in-One Workspace Assistant, and connects the standard GitHub plugin using normal GitHub sign-in/authorization. Users must have the appropriate company membership and resource permissions. No user is required to create, paste, copy, store, configure or renew a personal API token, App private key, installation token, Actions secret, custom MCP connection, CLI or OpenAI API key. Normal connector authorization or organization approval may still be required.

A company-specific administrator-controlled private automation repository is the default production ownership boundary. The public distribution repository is not a shared cross-company credential store and must not host company credentials. Each company owns its dedicated GitHub App installation (when required), scoped permissions and protected Actions credentials. Short-lived installation tokens are minted inside the approved workflow and never returned to users or Assistant. Administrators maintain/rotate credentials and review permissions as needed; initial setup does not guarantee credentials never expire.

The direct connector uses the effective permissions of its actual connected identity. Actions using an App identity must independently verify trustworthy request provenance, caller authorization, allowed operation, target organization/resource IDs and current state. Organization membership alone is not authorization for elevated actions. If connector events cannot reliably identify the initiating user or no approved trigger exists, deny privileged execution and use administrator/native UI fallback. Ordinary users must not be asked to configure credentials as a workaround. Routine end-to-end chat-only operation is an acceptance requirement, not a currently proven capability.

See [Administrator installation and user onboarding](administrator-installation.md).
