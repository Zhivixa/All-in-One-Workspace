---
name: logging-error-handling
description: "Design structured diagnostics, safe exception boundaries and resilient retries in any stack."
---

# Logging Error Handling

Read [operating contract](../../references/operating-contract.md), the bound Assistant repository's approved module catalog and consumer policy at the pinned snapshot, and the repository's approved conventions. Require the applicable enabled domain, native permissions, actual tools and approval before execution. Skills are guidance, not permission grants. Preserve unrelated files; verify results and disclose unavailable checks. Keep artifacts in English unless the project explicitly requires otherwise.
Applicable scope: software-engineering. Do not use this skill to bypass another disabled module or approval gate.

Use the stack's approved logging abstractions and structured fields: operation, component, correlation/trace ID and non-sensitive context. Configure sinks, levels, filters, retention and access; avoid logging secrets, personal data or sensitive payloads. Do not let optional remote sinks unnecessarily disrupt processing. Separate expected validation/business failures from unexpected faults; handle at the appropriate boundary, avoid duplicate logs, sanitized client errors and silent exception swallowing. Preserve internal diagnostic context securely.

Retry only identified transient failures on idempotent or explicitly protected operations. Bound attempts, delay, elapsed time and cancellation; backoff/jitter where appropriate, no blind replay of partial writes. Externalize retry/timeout settings with validated defaults and fail-fast conditions. Use ecosystem-appropriate logging, tracing and error handling (see language profiles); no mandatory provider or retry library. Distinguish logs from verified incident resolution.
