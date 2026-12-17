# ADR-001 — Native GitHub integration and Actions
Date: 2026-12-16
Status: Accepted design.

GitHub is the system of record for company management, engineering, product planning, ticketing and documentation. Members use their own native GitHub accounts and granted repository/Project permissions. Adapt business semantics to native Issues, Projects, repositories and workflows.

Use the native interface and reviewed fixed REST/GraphQL routes. Owner-only configuration and explicit approval govern structural operations. Actions must independently verify the native actor, scope, immutable inputs and expiry. Never rely on text assertions as authentication. Use scoped GitHub Apps only where required; isolate credentials and permissions for Automation, provisioning, access administration and CI/CD. No centrally shared company credentials; ordinary members do not need additional administrative credentials.

Keep organization data in its authorized repositories. The publisher supplies versioned templates and tools only. Native permissions enforce access; review actual capability and execution evidence before asserting success.
