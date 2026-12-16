# Independent organization policy

The Workspace installer and signed update engine use only the pinned Workspace publisher. No AI package or external guidance publisher is needed. Native operations and permissions remain unchanged. Fresh installations contain a private configuration repository and a separate read-only policy projection. Protocol 2 publishes catalog, operating contract, version receipt and approved settings; it has no managed skills, skill index, plugin manifest or bootstrap package.

For compatibility the existing repository name `aio-workspace-ai-assistant`, registry key `assistant`, receipt kind and policy filename are temporarily retained. They identify the policy projection, not an installed application. Existing protocol 1 installations are still readable. Do not rename, delete, reinstall, migrate or apply a signed update to them automatically. A later reviewed identity/schema migration must preserve repository IDs, permissions, custom settings and rollback evidence.

External clients are optional and must implement protocol 2 separately. A protocol 1 client must fail closed on protocol 2 rather than guessing routes. The native installer, runtime and update mechanisms do not require any client. Source changes do not certify live installation, upgrade, or independent-user access.
