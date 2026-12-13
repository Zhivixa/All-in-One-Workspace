# Runner and security settings

During installation choose Standard (Free or paid; repository Actions secrets) or Enhanced (supported paid private environments), select optional modules, then Hosted or Self-hosted for Automation and (only if CI/CD Management is enabled) CI/CD. Hosted is the default. Secrets are never committed to Git.

For Self-hosted, enter a dedicated label and optional VM hostname/IP. The address is inventory only: register the Linux runner in GitHub Settings > Actions > Runners, using the GitHub repository URL for Automation and an authorized repository/organization scope for CI/CD. The runner connects outbound to GitHub over HTTPS. Install Git, GitHub CLI, Node.js 20+ and the required SDK/tools. Do not share Automation and build machines or runner access; labels alone are not an access boundary. Do not allow untrusted workflow writers into the configuration repository.

Settings: `custom/runtime-settings.json` in aio-workspace-config. To change enabled modules, runner mode, label or host later (no reinstall), from an authenticated owner checkout:

```sh
node core/tools/run-workspace-runtime-config.mjs example-sandbox 123 456 --apply
```

Drain active runs first; register and verify the new Automation runner before switching. Pending registration leaves Automation disabled. No automatic fallback. The Assistant repository update checker stays GitHub-hosted unless separately configured. The security mode is chosen before activation; changing an active key storage mode requires separate owner-approved key rotation/migration.

If CI/CD Management is enabled, for an existing registered build repository, register a separate CI/CD runner and apply the stored build preference:

```sh
node core/tools/run-workspace-runtime-config.mjs example-sandbox 123 456 --build-repository my-project --apply
```

Use `AIO_CICD_RUNNER` in its workflow; see `core/starter/ci/dotnet-ci.yml` for a small example (install/pin the required SDK). No sample or build repositories are created by the installer. Never grant operational repositories access to the Automation runner. Self-hosted jobs still depend on GitHub queue/API/storage limits.

Core management is always included; optional modules default off. Disabling a module stops Assistant module-specific operations, not existing external workflows or GitHub permissions. No resources are removed. Runtime schema 1 candidates require a reviewed settings migration; new installations use schema 2. See [modular Assistant](modular-assistant.md).

Repository-driven distribution: see [protocol 1](repository-driven-assistant.md). Local approved Assistant policy and dynamic catalog are separate from native permissions. No Marketplace or automatic installed-package rewrite; package distribution and live mobile acceptance remain pending.
