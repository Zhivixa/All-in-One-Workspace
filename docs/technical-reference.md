# Technical reference

For maintainers and implementation teams. Start with [Fundamentals](fundamentals.md) or the [Administrator guideline](administrator-installation.md) for a guided introduction.

| Topic | Reference |
| --- | --- |
| Architecture | [System design](system-design.md) · [Company domain model](company-domain-model.md) · [Standard integration ADR](adr-001-standard-github-integration.md) |
| Configuration | [Template as Code](template-as-code.md) · [Company blueprint](../config/company-blueprint.json) · [Master configuration](../config/workspace-template.json) |
| Business rules | [Business rules](business-rules.md) · [Operation catalog](../config/operation-catalog.json) |
| Deployment | [Company deployment](company-template-deployment.md) · [Repository provisioning](repository-provisioning.md) · [Installation and updates](installation-and-updates.md) |
| Automation | [Action design](action-design.md) · [Security](automation-and-security.md) |
| Permissions | [Users and access](users-and-access.md) · [Repository governance](repository-governance.md) |
| Readiness | [Delivery plan](delivery-plan.md) · [Release metadata](../release.json) |
| Starter assets | [Starter files](../starter/) · [Examples](../examples/) · [Offline tools](../tools/) |

## Development approach

Keep the company model, business rules and user experience independent. Review public upstream implementations before rewriting established automation patterns. Reuse only after checking licenses, dependencies, security and compatibility. Public source alone is not a license. Record provenance, notices, versions and integration decisions. Do not add unnecessary services, unnecessary external integrations or ordinary-user credentials. No upstream code was incorporated in this documentation update.
