# Current checkpoint — 0.4.0 candidate

The Workspace provides GitHub-native company management. Its independent installation creates one private system repository: `aio-workspace-config` (owner-only authoritative configuration, registry, operational rules, module catalog, runtime settings, templates and management tools). Native policy protocol 3 uses this single repository; operational members work through their authorized native repositories and Projects. Business repositories, Projects, products, teams and access are created only through approved operations. No sample data or automatic permission grants.

## Current work

- Native installer and managed update contracts use the immutable Workspace publisher source.
- Separate Automation and CI/CD runners, Standard/Enhanced security, signed update checks and owner-controlled fixed operation routes remain in scope.
- Fresh installation, reader access, migration and rollback must be verified before promotion. Existing installations are not reset or adopted automatically.
- Existing verified native lifecycle and provisioning evidence remains available in Git history and the [verification index](verification-index.md). It does not establish current release certification.

## Next acceptance

Review the exact candidate CI result. Use [Production acceptance](production-acceptance.md) to verify native installation, registered resources, permissions, scoped reader access and update/rollback on an authorized target. A separate reviewed migration is required for installations with older system layouts. Do not change existing organizations by running a fresh installer.
