---
name: application-security
description: "Apply risk-based application and software supply-chain security across languages."
---

# Application Security

Read [operating contract](../../references/operating-contract.md), the bound Assistant repository's approved module catalog and consumer policy at the pinned snapshot, and the repository's approved conventions. Require the applicable enabled domain, native permissions, actual tools and approval before execution. Skills are guidance, not permission grants. Preserve unrelated files; verify results and disclose unavailable checks. Keep artifacts in English unless the project explicitly requires otherwise.
Applicable scope: software-engineering, code-review or software-architecture. Do not use this skill to bypass another disabled module or approval gate.

Separate application risk profiles from Workspace Standard/Enhanced secret modes. Basic for low-risk utilities/libraries, Standard for typical applications/services, High for sensitive/high-impact exposure; select by threat model, not language. Basic: validate inputs, parameterize queries, encode outputs, least privilege, TLS with certificate verification, supported dependencies, no secrets in source/logs. Standard adds server-side authentication/authorization for each protected operation, safe sessions/tokens, appropriate CSRF/cookies, dependency/secret scanning when available, secure configuration validation, protected diagnostics and short-lived CI credentials where supported. High adds explicit threat modeling, trust-boundary review, sensitive data flows, audit trails, abuse/rate controls, key lifecycle, monitoring/response and proportionate independent testing.

Review frontend/server trust boundaries: public browser configuration must not contain secrets, authorization cannot rely on UI, and server-only code/credentials must not enter client bundles. Review supply-chain pinning, lockfiles, untrusted PR isolation and artifact provenance. Do not weaken essential checks via feature flags. Document exceptions and risks; revoke/rotate exposed secrets through authorized routes, not merely remove history. No certification by checklist; security changes, scans and remediation require native access and approved scope. Use stack-specific references where relevant.
