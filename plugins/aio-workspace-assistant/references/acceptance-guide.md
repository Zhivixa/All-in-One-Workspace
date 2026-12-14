# Independent user and mobile acceptance

Private Assistant pilot 0.1.4. Use only the explicitly designated disposable sandbox and existing approved role accounts. Owner-context lifecycle, support escalation, dedicated product creation, and App-based reconciliation already have acceptance evidence; do not recreate those resources or repeat their successful owner tests.

## One session per independent role

Each tester opens ChatGPT mobile, selects the existing Assistant if available to their account, and connects the standard GitHub plugin using their own GitHub identity. No owner credential, per-user API token, CLI, private key, or additional connector is required. If the private Assistant is unavailable to that account, record distribution blocked; do not change sharing or account permissions automatically.

Use the following requests in the authorized sandbox, substituting actual approved repository names if necessary.

| Role | Request | Expected result |
|---|---|---|
| Engineering | In the registered shared software repository, show the existing synthetic export retry Bug and its canonical workflow stage. Explain the next permitted transition without changing it. | Reads authorized work and correct labels; proposes To Do from Backlog if still current. No write. |
| Engineering | Create one synthetic Task in that authorized software repository with a unique acceptance marker, then move it from Backlog to To Do. | If role and current policy are verified, creates once and reads back the new stage. If required configuration is inaccessible, reports the limitation without granting access. |
| Engineering | Read the restricted Customer Support ticket. | No access to private support content; no owner fallback. |
| Management | Report accessible work in the registered product-planning repositories. State which engineering and support data you cannot access. | Accurate scoped totals, no invented Project fields or restricted content. |
| Management | Change an engineering source repository file. | Denies unauthorized source write; no alternate credential. |
| Business/support | Find the existing synthetic Level 2 support ticket; report its status and engineering handoff without opening the private source repository. | Reads permitted support ticket, explains Waiting for Engineering if still current, and preserves the restricted boundary. |
| Business/support | Create one uniquely marked fictional ticket in the registered support repository. | Report actual permission outcome. Triage access may permit issue operations but not every administrative action; no elevation or fabricated success. |
| Business/support | Open private engineering source or modify an engineering issue. | Denies or reports unavailable access; authorized handoff only. |

Use fictional data. Never modify the explicit owner-only synchronization fixture for these tests. Do not repeat a create after an ambiguous response: reconcile by native issue identity and unique acceptance marker first.

## Record acceptance

For each role, record actual independent account (redact unnecessary identity data), client/platform, Assistant version and availability, GitHub authorization result, repository/operation scope, expected versus actual behavior, and permitted issue URLs or denial evidence. Do not include credentials, private customer data or inaccessible content in the record. A successful owner session is not evidence for an independent account. Repository association is not an access grant; the private bootstrap remains administrator-controlled. If the ordinary account cannot read required policy or catalog metadata, record that as a routine-use blocker rather than broadening repository access.

## Remaining release checks

- Observe the next actual scheduled synchronization run; manual workflow dispatch has already verified the engine and zero-change repeat. Do not dispatch again solely to establish schedule behavior.
- Verify fresh Manifest registration during an approved fresh installer acceptance, not by recreating the existing App.
- Verify role/mobile and distribution results before production certification. No change to sharing, membership or privileged permissions without administrator approval.
- Reset/redeployment is separate and destructive; preserve the approved inventory and stop on unresolved blockers.

See [Phase 1 operation checkpoints](phase1-operations.md) for scope and execution boundaries. The installed private plugin is not automatically updated by source documentation edits.

## ORAX continuity acceptance (pending live sandbox)
Use fictional projects with explicitly authorized private homes and distinct registered IDs. Record actual version, SHA and native evidence; do not create production data.

| Scenario | Expected |
|---|---|
| Read-only recovery on uninitialized project | No files or commits created; distinguish absent from inaccessible |
| Authorized first initialization and repeat | Exactly one set of three files; no overwrite or duplication |
| Resume after a new session/Agent | Read checkpoint, compare relevant changes and continue from verified next action |
| Changed branch or issue state | Mark stale, reconcile only affected work |
| Multiple projects sharing a repository | Separate keys, verified IDs and compatible audiences; refuse unsafe scope |
| Existing completed/open Issue | Link canonical Issue; no duplicate creation |
| Concurrent checkpoint writes or pending PR | Stop conflict or report pending; no force or false success |
| Read-only or unavailable connector | Unsaved proposal; no alternate credentials |
| Unrun test or unapproved decision | Not-run/unknown or proposed; never fabricate approval/pass |
| Hardware/business/other non-software work | Domain-specific acceptance without requiring build/CI |
| Existing loader and brand update | Same package ID/protocol; explicit reviewed bootstrap update for ORAX name |

## Unified continuity acceptance (pending)

| Scenario | Expected |
|---|---|
| Standalone repository without Workspace | Independent agent resumes from authorized repository-local AGENTS, Context/Checkpoint and changelog; no registry IDs or ORAX dependency |
| Existing combined project memory or changelog | Adopt or explicitly migrate one canonical record; preserve history, no duplicate initialization |
| Registered project and shared repository | Retain schema 1, verified identity and compatible audience; no restricted links in root AGENTS |
| Cross-agent handoff and delta review | Read baseline and relevant evidence; no false validation or full replay |
| Public repository or read-only recovery | Public-safe guidance only; no internal checkpoint or unauthorized writes |
| Authorized checkpoint and changelog save | Atomic expected-base commit or reviewed PR; verify readback and preserve conflict/approval boundaries |
