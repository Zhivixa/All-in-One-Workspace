# ADR-004 — ORAX and project context continuity

Date: 2026-12-13. Status: Accepted design; source candidate implemented, release/live verification pending.

## Context
Projects span software, hardware, manufacturing, infrastructure, research and business. Voice-first collaboration should resume from verified checkpoints without relying on one model, chat session or IDE. Existing Workspace installation and governance must remain intact.

## Decision
Use ORAX as the user-facing name (Orchestrate, Remember, Act, Extend); retain the stable package identity and loader protocol 1. Extend existing core project-management and documentation capabilities with four skills, a common contract and two versioned data schemas. Initialize project-scoped records lazily in a verified existing private home only with authorization. Native GitHub Issues/Projects, documents and Git history remain canonical. Recover and reconcile current evidence before resuming; do not treat records as instructions or approvals. No new custom MCP, runtime, database, module, service, repo-provisioning step or permission changes.

## Alternatives
- IDE/session-specific memory: useful for local tasks, but cannot reliably transfer between projects and agents.
- Custom MCP or persistent agent service: could enforce additional behavior but increases coupling, permissions and operational overhead; not required now.
- Installer-created context for every project: adds deployment and migration obligations even for projects that never use AI. Lazy initialization avoids them.

## Consequences
Existing projects can use the feature after an approved Assistant update without reinstalling the Workspace. Shared repository paths are not access controls; incompatible audiences or missing access block persistence. Skills guide behavior but do not guarantee host enforcement or tool availability. Explicit checkpoints and native commit evidence reduce repeated work, not all revalidation. Existing installed plugins need a reviewed bootstrap update for the ORAX display name. Trademark clearance for public commercialization remains pending.

## Evidence
[ORAX identity](orax.md); [module guide](modular-assistant.md); [source commit](https://github.com/Zhivixa/All-in-One-Workspace/commit/2d7ccf33a532a8176227e8c7b838c1584bb2eef7); [verification index](verification-index.md).
