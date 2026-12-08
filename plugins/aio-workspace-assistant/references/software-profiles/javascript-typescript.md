# JavaScript / TypeScript

Inspect package.json, package manager and lockfile, engines, tsconfig, module format (ESM/CommonJS), build/test scripts, lint/format rules and actual execution targets (browser, Node, other runtime). Preserve package manager and version compatibility. Use JS or TS as declared; TypeScript may be proposed for a new project where static typing is useful, not forced on existing JavaScript.

Prefer clear interfaces, small functions/modules, meaningful types and strict settings where adopted. Avoid unnecessary any/unsafe assertions; runtime input validation is still required. Handle promises, errors, cancellation and resource lifecycle; don't block the event loop. Do not expose server-side secrets or sensitive payloads in client code. Use appropriate escaping, dependency review, secure package handling and explicit configuration.

Use existing npm/pnpm/yarn scripts, frozen/locked installation appropriate to the manager, and the configured ESLint/Prettier or alternatives. Use the configured type checker, test framework (e.g. Vitest, Jest, node:test) and browser tests as applicable. A transpile/bundle step alone is not type checking or runtime verification. Avoid unapproved dependency installs, lockfile churn and mass formatting.

References: https://developer.mozilla.org/docs/Web/JavaScript ; https://www.typescriptlang.org/docs/
