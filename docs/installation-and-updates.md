# Installation and updates — generation 2 candidate

The accepted architecture is [ADR-002](adr-002-configuration-only-installation.md). Install only private aio-workspace-config and aio-workspace-ai-assistant; do not create sample projects, products, teams, issues or operational repositories. The existing sample deployment is historical. Never migrate or rename it automatically.

## Organization-owned source
The config repository carries managed core/config, core/starter and core/tools, an empty registry/resources.json and organization-owned custom/ and catalog/. Assistant carries the plugin package at core/ and organization-owned custom/. Use the installed organization's repository for runtime configuration. No organization data is sent to the publisher. Use the existing standard GitHub connector with individual accounts.

## Updates
A read-only daily update check runs independently in each system repository using its own read-only GitHub token. It verifies the publisher ID and a release manifest SHA-256 digest, resolves the release tag to an exact commit, then evaluates the local update policy. Only explicitly approved stable release manifests qualify. Security, bug, skills and documentation updates may be automatic candidates; features, schema migrations and breaking changes require approval. Manual mode suppresses scheduled checks. The checker does not apply updates: secure coordinated apply, managed-path diff, integrity validation, migration and rollback remain to be implemented and verified. Never replace custom/, catalog/, registry/, credentials or identities. Do not treat a candidate check as installation.

## Distribution
Marketplace import, synchronization and automatic updates of installed ChatGPT plugins are explicitly deferred. No Marketplace file is installed by the new bootstrap. Account eligibility and organization-owned package installation are separate acceptance gates.

## Compatibility
Legacy owner pilot remains unchanged. New installer candidate, native generic provisioning, App registration without sample fixtures, CI, real installation, access enforcement and updates must pass separately before promotion. Main and published release metadata remain unchanged.
