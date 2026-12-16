# Organization policy

The private `aio-workspace-config` repository is the owner-only authority for organization configuration, runtime settings, resource registry and managed tools. The separate private `aio-workspace-policy` repository publishes approved operational rules and management-module settings for authorized members.

The policy manifest (schema 2, protocol 2) identifies the module catalog, operating contract, published `custom/organization-policy.json` and installed version receipt. Verify exact organization and repository IDs, current immutable revisions, matching source/version and actual permissions. Policy settings are not permission grants. Core domains are included, optional domains are disabled by default and dependencies must be satisfied.

Administrators may preview or publish policy from the protected configuration checkout:

```sh
node core/tools/run-workspace-policy-publish.mjs ORGANIZATION ORG_ID CONFIG_ID
```

Append `--apply` after review; `--pause` or `--resume` controls publication availability. Use runtime configuration for module and runner changes. Preserve local settings and do not grant ordinary members config access.

Fresh installation rejects existing reserved system repository names. Changes to older installed layouts require a separately reviewed migration preserving repository identities, native access, data and rollback evidence. No automatic adoption, rename or deletion.
