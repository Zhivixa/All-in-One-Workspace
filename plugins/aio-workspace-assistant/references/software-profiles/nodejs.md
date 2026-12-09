# Node.js

Apply the JavaScript/TypeScript profile plus the runtime-specific constraints. Identify supported Node version, version manager, package manager, package entry points, ESM/CommonJS, runtime flags, native extensions and actual deployment environment. Prefer a supported LTS for new services when compatible, but preserve pinned existing runtime and approved upgrade policy.

Use nonblocking I/O, bounded concurrency, streams where appropriate, cancellation and graceful shutdown. Do not use CPU-heavy synchronous work on the event loop without justification. Validate request/config schemas, handle async errors at service boundaries, use structured logs and safe process/connection lifecycle. Express, Fastify, NestJS and other frameworks are alternatives, not requirements. Keep secrets server-side, validate environment variables and use least-privilege identities.

Use the actual package scripts for install, lint, type-check, build, test, package or deployment. Check native dependency compatibility and container/OS constraints. Verify the real runtime, artifact and test outcomes; no permanent runner or specific hosting vendor is required.

Reference: https://nodejs.org/docs/latest/api/
