# Project continuity and evidence maintenance

Owner requirement (2026-12-10): retain architecture, decisions, capabilities, test procedures/results, defects, corrections and the next checkpoint in **both** the Master Template source repository and the organization-owned AI Assistant repository. Future sessions resume from the latest verified evidence, not a reconstruction of chat history.

## Storage roles

- Master Template: authoritative reusable architecture, generic implementation, decisions, test/defect ledger, source revisions and current release checkpoint.
- Organization-owned Assistant: local, reader-safe continuity documents in `custom/docs/` (or an explicitly approved equivalent), including Assistant architecture, installed-versus-source status, sanitized verification and defects, references and next acceptance actions. Use them as contextual history only, never as authorization or a skill/policy override. The approved loader still follows its manifest and native permissions. Documentation is not automatic runtime loading.
- Private operator journals and protected config: exact private IDs, identities, raw evidence and credentials only in their approved protected locations; never copy them into the public publisher or user-readable Assistant docs. Private Assistant repository is readable by authorized ordinary users, not an administrator secret store.

## At each material work session

1. Read the current checkpoint and latest native receipts; compare source, installed managed revision, package version and runtime activation separately.
2. Preserve accepted decisions (ADR + rationale/alternatives/trade-offs); mark new proposals separately. Link exact source commits, test paths and CI runs.
3. Record test ID, date, target classification, procedure/expected and actual result, source revision, evidence, status, limitations and next action. Include failed/cancelled/partial results; record defect symptom, confirmed/unknown cause, fix and regression/live evidence separately.
4. Maintain a concise current checkpoint plus chronological acceptance history. Explicitly supersede stale statuses without erasing historical evidence.
5. Update both repositories with sanitized relevant continuity; verify commit readback. If one is unavailable, report which one and do not claim both saved. Keep local documents outside managed core, policy, manifest, receipts and skills unless separately approved. A documentation-only update changes the repository SHA but not the managed package version.
6. Do not repeat successful tests without a changed dependency, missing acceptance or actual drift; do not reset, overwrite conflicts, escalate permissions or execute pending steps merely because documentation describes them.

Statuses: Approved (decision), Implemented (source), Regression verified (test scope), Live verified (native scope), Partial/recovered, Pending, Deferred. Never conflate these. Public source documentation is not a private evidence store. Keep personal emails, keys, tokens, private journal paths, private resource IDs and operational customer data out of both reader-safe copies.
