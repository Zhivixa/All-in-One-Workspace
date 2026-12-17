# Organization operating policy

The private `aio-workspace-config` repository is the single authority for configuration, registry, operational rules, templates, runtime settings and management tools. Only trusted organization owners may access it. Members use their assigned native repositories and Projects; do not expose configuration files to grant selective read access.

The native policy manifest (schema 3, protocol 3) identifies the module catalog, operating contract, runtime settings and installed version receipt. Runtime settings are the sole source of module selection. Core domains are included, optional domains are disabled by default, and dependencies must be satisfied. Settings do not grant native permissions.

Use the approved [runtime configuration](runtime-configuration.md) procedure to change modules and runner settings. Review plans and approvals before writes.

Fresh installation rejects existing reserved system repository names. Older installed layouts require separately reviewed migration with preserved native identities, access, data and rollback evidence. Never automatically adopt, rename, delete or reset an existing repository.
