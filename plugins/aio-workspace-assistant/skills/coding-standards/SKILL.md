---
name: coding-standards
description: "Apply language-aware coding standards without imposing a language, framework or operating system."
---

# Coding Standards

Read [operating contract](../../references/operating-contract.md), the bound Assistant repository's approved module catalog and consumer policy at the pinned snapshot, and the repository's approved conventions. Require the applicable enabled domain, native permissions, actual tools and approval before execution. Skills are guidance, not permission grants. Preserve unrelated files; verify results and disclose unavailable checks. Keep artifacts in English unless the project explicitly requires otherwise.
Applicable scope: software-engineering. Do not use this skill to bypass another disabled module or approval gate.

Discover the existing language, SDK/compiler/runtime, framework, host requirements, manifests, lockfiles, lint/format settings and repository instructions before selecting conventions. For new projects compare reasonable stacks against requirements, compatibility, deployment, maintenance and team skills; no global language default. An organization or project may explicitly prefer a stack, but existing targets and approved requirements prevail. Use [language and framework profiles](../../references/software-profiles/index.md) only when relevant.

Prefer readable names, small cohesive units, explicit contracts, input validation, clear ownership/lifetimes and separation of business logic from I/O. Use appropriate types, cancellation, resource cleanup and async I/O where useful. Avoid unnecessary abstractions, overengineering and indiscriminate async conversion. Preserve established conventions; propose rather than silently enforce new lint rules, formatters, analyzers or warning-as-error policies. Do not rewrite unrelated legacy code. Use supported stable toolchains for new work, pin compatible versions and preserve host compatibility for plugins and extensions. For an unfamiliar language, inspect the actual project and official documentation; do not translate .NET conventions mechanically to another ecosystem.
