# Repository provisioning

The reusable engine creates only approved private repositories in a verified organization. The public source includes an inactive workflow starter, not an enabled privileged workflow. Each company owns its private execution repository, manifest, App and credentials.

| Step | Location | Action |
| ---: | --- | --- |
| 1 | Target organization | Create private `company-config` with README. Record actual organization and repository IDs. Restrict writes and verify protections. |
| 2 | Private company-config → Code | Copy reviewed `config/`, `tools/`, `examples/` and `starter/` from a recorded source commit. Copy [validation](../starter/actions/validate-company-template.yml) and [provisioning](../starter/actions/provision-company-repositories.yml) starters into `.github/workflows/` only in the private repository. |
| 3 | Private configuration | Copy [deployment example](../examples/deployment-repositories.example.json) to `config/deployment/repositories.json`. Replace fictional organization and bootstrap IDs, choose isolated names and bind verified existing IDs. Do not include the existing company-config in the create list. |
| 4 | Actions → Validate Company Template | Run all offline checks: 21 planner, 17 policy, 10 engine and 16 execution-context checks. Confirm every test ran. |
| 5 | Actions → Provision Company Repositories | Run `plan` on the default branch without credentials; review proposals. |
| 6 | Administrator guideline, groups 6–7 | Independently review code, access, protections and actual runner results before configuring the company-owned App, administrator variable, App ID and private-key secret. |
| 7 | Provision Company Repositories | Run `inspect` with exact organization login in `confirm_organization`. Review metadata-only decisions and `approved_digest`. |
| 8 | Same Action | Run `apply` only after approval, with exact login and reviewed digest from the same commit. The runner rechecks observed decisions before creating repositories. |
| 9 | Actions logs / registry | Record verified IDs in the private bindings and registry. Reconcile partial failure before retrying; inspect again after changes. |

## Safety and preview

Manual dispatch only, private company-config with verified native ID and owner, default branch, configured administrator as original and triggering actor, active App installation in target organization. Administration write and all-repository App installation are broad permissions: approve only the isolated pilot scope and restrict source edits and credentials to trusted administrators. Verify permissions and code review independently. Inspection covers manifest names, not a complete organization inventory. The digest binds the commit, manifest and decisions, but cannot lock outside changes. The engine rechecks collisions, never deletes or adopts resources, and verifies ownership and visibility. Revoke short-lived tokens when possible. Never expose credentials.

The 16 execution-context tests passed in the authoring runtime. Actual GitHub runner/API execution remains unverified, as do Project, team and permission provisioning. No company credentials or active privileged workflow in the public repository.

[Administrator guideline](administrator-installation.md) · [GitHub App installation tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app)
