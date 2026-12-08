# All-in-One Workspace — generation 2 candidate

Generation 2 candidate: the default launchers now target configuration-only installation. The new source bundle creates exactly two private system repositories, no operational resources, and an empty registry. Automatic dedicated/shared allocation and universal product planning are implemented as pure plans. The organization-owned Assistant package is copied into its own repository. Daily read-only release detection and update-policy decisions are implemented; secure apply/rollback and native generic provisioning, App activation/routing and migration remain pending. Marketplace and automatic installed-plugin/device synchronization are excluded. No current Sandbox resources, existing App, installed plugin or main branch were changed. CI and live generation 2 installation are not yet verified.

See [ADR-002](docs/adr-002-configuration-only-installation.md) and [Installer README](installer/README.md) for current candidate scope. The prior preview below is historical.

---

# All-in-One Workspace

### One connected workspace, powered by GitHub and assisted by AI

**One place for your work. One assistant to help you get things done.**

![Company management overview — GitHub foundation, management layer and ChatGPT Assistant](docs/assets/company-overview.svg)

## Why All-in-One Workspace?

Instead of learning and connecting a different application for every team, bring suitable company work into one connected foundation.

- **Keep information together:** source code, engineering documents, tasks, tickets and product records in their appropriate GitHub homes.
- **Manage work consistently:** use shared company definitions for products, Projects, workflows, forms, views and reports.
- **Work naturally:** ask ChatGPT to teach you, guide your work and report authorized results through All-in-One Workspace Assistant.

The goal is a simpler experience for staff, technicians, engineers, managers and administrators — each working within their own access. No custom MCP, separate application server or per-user API token for supported routine work.

## Delivery roadmap and continuation

Phase 1 delivers native GitHub and the AI Assistant; Phase 2 adds the optional highly available Portal. See the [Product roadmap](docs/product-roadmap.md), [Project state and resumption guide](docs/project-state.md), [Delivery plan](docs/delivery-plan.md), and [Acceptance records](docs/acceptance-records.md). See the [Installer release candidate readiness](docs/installer-release-candidate.md) for tested revisions and release gates. Use the project state as the entry point for continuing development; review the active branch and live evidence before changing deployment resources.

## Explore

| Start here | Discover |
| --- | --- |
| 🧩 [Fundamentals](docs/fundamentals.md) | Understand products, Projects, repositories, workflows and views. |
| ⚙️ [Administrator guideline](docs/administrator-installation.md) | Install independently with PowerShell or Bash, or follow the manual guide. |
| 💬 [User guideline](docs/user-guideline.md) | Learn the system and start working through ChatGPT. |

Already using the Assistant? Ask: **“Show me how this system works for my role. Guide me one step at a time.”**

---

*Public source preview: Template 0.2.0 / Assistant 0.1.3. Live provisioning, native Projects automation and separate-account/device testing are not certified. This framework is not a complete ERP replacement. Public visibility is not a reuse license; license selection is pending.*

[Installation and updates](docs/installation-and-updates.md) · [Technical reference](docs/technical-reference.md) · [Assistant source](plugins/aio-workspace-assistant/)
