# Installation and updates

## Managed ChatGPT workspace
An eligible workspace administrator imports this repository through Admin Console > Plugins > Add > Import marketplace. Source is https://github.com/Zhivixa/All-in-One-Workspace, Path blank, Branch main for reviewed rolling updates or a release tag/commit for a pinned version. The root .agents/plugins/marketplace.json points to the bundled skills-only Assistant. Review the import report, installation policy and standard GitHub connection. A daily sync checks changes, or the administrator selects Marketplaces > Sync now. Sync does not connect end-user accounts or grant GitHub permissions.

## Personal ChatGPT accounts
A public source repository does not automatically publish a plugin to the public ChatGPT directory or update manually uploaded copies. Public directory submission and approval are separate; ZIP installation/update is subject to account and feature eligibility. Use a published directory release if available, or supported installation/update of the versioned package. Do not promise universal personal account install or automatic updates before testing.

## Company template
Create or select a company organization, review generic config and product catalog, create a protected admin execution location, configure company-owned credentials only if needed and validate target IDs/permissions. Review a dry-run before any apply. Do not copy or overwrite a deployed company's data, secrets, IDs or membership. Updates are explicit versioned migrations, with backup, drift review, approval and verification. The shared repository is the distribution source, never a runtime credential store.

## Installer acceptance

Windows PowerShell is the primary end-to-end acceptance platform. The Bash launcher for Linux/Ubuntu and macOS is maintained against the same pinned Node.js engine and documented, but real installation testing is deferred for these platforms. A Windows-only acceptance decision does not certify Linux/macOS. Use the [Administrator Installation Guide](administrator-installation.md#automated-installation-recommended) for the reviewed candidate commands and read-only preflight.

## Compatibility
Template 0.2.0 and Assistant 0.1.3 are preview versions. Native Project deployment, elevated Actions and separate-account acceptance remain unverified. The ordinary user does not configure tokens; administrator fallback is required for unsupported or unverifiable actions.

References: [Marketplace import and sync](https://help.openai.com/en/articles/20001504-importing-and-syncing-plugin-marketplaces-from-github), [Marketplace format](https://learn.chatgpt.com/docs/enterprise/plugin-management), [GitHub repository templates](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template).
