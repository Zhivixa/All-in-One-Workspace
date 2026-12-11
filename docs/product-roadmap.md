# Product roadmap — two delivery phases

Status: Owner-approved scope and availability requirements; detailed Portal architecture remains subject to design review.

## Phase 1 — Native GitHub and AI Assistant

Priority: deliver usable, independently installed workspaces as early as possible. Use the existing GitHub organizations rather than creating duplicates; verify each organization's identity and obtain deployment approval. Maintain GitHub Free compatibility wherever feasible.

- Complete installer acceptance, including repeat/resume, reset/redeployment safety, role access and verified deployment receipts. Windows is the primary live installer test; Linux/macOS live testing remains deferred.
- Configure each independent company with the approved universal customizable product template, company-specific registry, repositories, projects, teams, workflows and permissions. Keep deployment data and customer information private.
- Use native GitHub web/mobile interfaces for navigating and viewing repositories, Projects, issues/tasks and products through their catalog/project representations.
- Use the All-in-One Workspace Assistant in ChatGPT, especially mobile, for authorized creation and modification of products, projects and tasks; customer support ticket operations; management, engineering and technician reports; and supported workflow operations.
- Ordinary users use their own GitHub and ChatGPT identities. No personal API token or additional application server is required for supported routine work.
- Verify standard connector coverage. Operations not supported directly (including native product provisioning, repository and Project creation) require a reviewed, least-privilege automation path with trustworthy actor identity, explicit authorization, target binding and verified results. Native administrator fallback remains available until those paths pass.
- Validate role separation, negative access tests, real mobile journeys, reporting accuracy and lifecycle actions before declaring operational readiness. Phase 2 is not a prerequisite for Phase 1. Do not retire any existing system without acceptance and explicit migration approval.


### Rollout sequencing (owner-approved, 2026-12-10)

Finalize the reusable limited Master Template before onboarding real company organizations. Separate-account Sandbox acceptance is deferred; verify each company's actual ordinary-user access and Assistant installation during its own explicitly authorized rollout. Keep the organizations, their private Assistant repositories and permissions independent. No stable production claim or unverified privileged automation.

## Phase 2 — Custom Portal

Deliver an optional, self-hosted graphical application that becomes the primary graphical interface after production acceptance. Native GitHub remains a fully independent fallback, and the AI Assistant continues to work without the Portal.

Scope: role-based dashboard, configuration-driven grouped sidebar and service links, projects, product catalog, issues/tasks, support, documents, forms, reports, and authorized REST/GraphQL operations. GitHub remains the authoritative work-data store. Use a lightweight modular design, a portable container image and standard protocols. Next.js and TypeScript are the owner-confirmed primary stack (React via Next.js). Octokit and other detailed technology choices remain subject to design review. Avoid proprietary hosting dependencies. Target approximately one month for implementation, security testing and production acceptance as a planning objective, not a delivery guarantee.

### Mandatory availability and deployment requirements

- Horizontally scalable application: identical immutable Docker image, multiple active replicas across independent hosts and datacenters, configurable health checks and external load balancing. A single container or host failure must not prevent service from healthy replicas.
- Stateless application replicas: no durable per-container state or dependence on sticky sessions. Use a shared, securely managed configuration version, consistent application/session keys and a deliberately designed cross-replica authentication/session mechanism. Do not use independent local SQLite databases for authoritative sessions or mutable shared settings. Evaluate a secure stateless signed/encrypted cookie design versus a highly available session store; credentials must not be exposed to browser JavaScript. Verify token refresh, revocation, expiration and failover behavior before choosing.
- GitHub is the source of truth. Avoid replication of task/project data as a second authoritative database. Use bounded caching, user/organization-scoped cache keys and API rate-limit handling. Prevent duplicate writes with idempotency and reconcile ambiguous mutation outcomes; no unsafe automatic retry.
- Separate liveness from readiness, exclude unready instances, gracefully drain traffic, support rolling upgrades and rollback. Use compatible configuration/session formats during rolling deployments. Protect origin endpoints and keep TLS, secrets and authorization consistent across replicas. Cloudflare Load Balancing or another standard health-aware load balancer is an optional infrastructure choice, not a mandatory application dependency.
- Enforce authorization server-side on every operation, using the intersection of GitHub user and app permissions, plus approved portal roles. Never use a shared administrator token for routine work. Isolate companies and their configuration, credentials and sessions.
- Exercise host loss, datacenter loss, load-balancer routing, session continuity, concurrent writes, deployment rollback and GitHub API degradation in acceptance tests. Establish explicit availability objectives and measure them; no absolute uptime guarantee. GitHub, DNS, authentication, load balancer and any shared state services remain dependencies. Portal failure must not affect native GitHub or the Assistant.

Detailed design choices, topology, session handling, operational objectives and security controls require review before implementation. No Portal code or production resources are changed by this roadmap.
