# Master-Template — GitHub Company Master

Public source preview — Template 0.2.0 / Master Company Assistant AI 0.1.1. This public repository is the canonical distribution source. This is not a certified one-click company installer.

A versioned GitHub-native company management template and skills-only ChatGPT companion. No custom MCP, external server, per-user API token or OpenAI API required for supported ordinary operations. Use your own standard GitHub plugin connection and the company's authorized permissions.

## Contents
- [Company model](docs/company-domain-model.md), [Template as Code](docs/template-as-code.md), [Business rules](docs/business-rules.md), [Action design](docs/action-design.md).
- [Company configuration](config/company-blueprint.json), [example catalog](examples/company.example.json), issue forms, checklist and role starters.
- Offline planner and issue-policy tests; generic repository provisioning engine. A company administrator must configure and validate a protected execution path; no privileged workflow enabled.
- [Master Company Assistant AI](plugins/master-company-assistant/) and [Marketplace manifest](.agents/plugins/marketplace.json).

## Install and update
See [distribution and updates](docs/installation-and-updates.md). Company admins own configuration, deployment, credentials and resource permissions. Ordinary users only need normal GitHub sign-in, their ChatGPT account and the available Assistant. Repository templates create independent copies; no automatic modification of deployed company data. Preview limitations apply.

License selection is pending publisher decision. Public repository visibility alone is not a reuse license.

## Governance and administration

- [Administrator installation](docs/administrator-installation.md), [architecture](docs/system-design.md), [user roles](docs/users-and-access.md), [deployment](docs/company-template-deployment.md) and [security](docs/automation-and-security.md).
- [Repository governance](docs/repository-governance.md): public read, authorized maintainer write only. Do not archive the distribution repository.
- [Repository provisioning engine](docs/repository-provisioning.md) and [delivery plan](docs/delivery-plan.md).
