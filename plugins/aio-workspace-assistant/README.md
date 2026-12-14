# ORAX — All-in-One Workspace AI Assistant (organization-owned candidate)

The installer copies this package to the customer's private aio-workspace-ai-assistant/core/. Runtime configuration is read from the customer's aio-workspace-config. This candidate plans products and projects without asking administrators to choose repositories. Native generic provisioning and automatic plugin/device distribution are not certified. Marketplace integration is deferred. Use the standard GitHub connector with the user's own account. Read references/operating-contract.md before operation.

## Modular skills (0.3.0 candidate)
Read the bound `aio-workspace-ai-assistant/core/config/workspace-modules.json` and `custom/assistant-policy.json` at the approved snapshot before routing. Core management is always available; optional Software Engineering, Architecture, Code Review, CI/CD, Release, Customer Support, Hardware Engineering, Manufacturing, Quality, Infrastructure and IT modules are owner-configurable. One Assistant, separate authorization and runners. No new credentials or external execution tools are supplied; verify actual connector/native support. Marketplace/device distribution is deferred.

The [skill index](references/skill-index.json) maps all 16 modules to primary and shared skills. Skills are not executable plugins or permission grants. A single Assistant package is retained; organization settings select optional domains. See the installed quick-start guide for hosted/manual onboarding without a VM.

Software engineering includes seven specialist skills and conditional [language/framework profiles](references/software-profiles/index.md) for .NET, Python, JavaScript/TypeScript, Node.js, React/Next.js and other stacks. Profiles never mandate a language or install a toolchain.

The user-facing package is `plugins/aio-workspace-loader` (organization copy `core/bootstrap-plugin/`), not this full skill source. Only one plugin is installed. Request-time guidance is not native skill hot-loading; no Marketplace access is required.

## Project context and continuity

ORAX stands for Orchestrate, Remember, Act, Extend. Four core project-management skills add project-scoped recovery, reconciliation, decisions and approved checkpoints for any project domain. See [continuity contract](references/project-continuity.md). Context is initialized only when explicitly authorized in an existing suitable private project repository. No custom MCP, database, service, runner or native tool registration. Existing domain gates, package identity and loader protocol remain unchanged.

Unified repository-owned continuity supports independent standalone projects without ORAX or Workspace. AGENTS.md is the common entry point, the existing changelog records meaningful changes, and Context/Checkpoint remain in one authorized project home. Registered operations retain schema 1 and existing permission gates.
