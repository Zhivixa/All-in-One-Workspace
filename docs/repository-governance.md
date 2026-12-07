# Public distribution repository governance

Canonical source: https://github.com/Zhivixa/All-in-One-Workspace

## Public read, restricted write

Anyone may read, clone and fork the public source. Only explicitly authorized Zhivixa maintainers may change the canonical repository or publish releases. Public forks cannot modify the canonical source. Public visibility is not a license grant. The repository must stay active, not archived, so authorized releases can continue.

## Administrator setup and verification

1. In repository Settings > Collaborators and teams (Manage access), audit direct collaborators and team access. Remove or downgrade unnecessary Write, Maintain and Admin grants. Organization owners retain administrative access. Check organization base permissions in Member privileges: inherited Write cannot be reduced by assigning a lower repository role. Coordinate any organization-wide change separately; do not disrupt other repositories.
2. In Settings > Rules > Rulesets (or Branches > protection rules), protect the default branch. Prefer an active ruleset that restricts updates/creation/deletion to approved release maintainers or a designated release app, prevents force-push and deletion, and uses appropriate pull-request review and validation. Configure bypass actors deliberately; preserve an authorized release path and verify it. Protect release tags as appropriate.
3. Audit Apps, writable deploy keys and workflow permissions. Use read-only default GITHUB_TOKEN permissions unless a reviewed release job requires more. Never store adopting-company credentials in this public repository.
4. Optionally disable Issues, Discussions and Wiki if a distribution-only experience is desired. External users may still propose pull requests via forks; do not merge without authorized review.
5. Verify a normal public reader cannot push or merge; verify the authorized release maintainer can publish. Recheck settings after updates.

These are required governance settings, not a claim that the settings are currently enforced. The standard connector can read repository/branch metadata and some rulesets but cannot change repository access or protection configuration. Administrators must apply and verify the settings through GitHub's native UI or a separately approved management path.

References: [Repository roles](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization), [Base permissions](https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/setting-base-permissions-for-an-organization), [Protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches), [Rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets).
