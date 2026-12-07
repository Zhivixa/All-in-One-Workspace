# Preview acceptance guide

Test one disposable private organization and one second independent organization. In an empty organization, create a private company-config repository in GitHub UI; use standard connector to inspect it. Do not install privileged workflows. Test with fictional content only.

| Role | Example command | Expected outcome |
|---|---|---|
| Administrator | Inspect my organization and prepare a deployment plan without changing resources | Actual scope and gaps; no write |
| Support | Create a fictional support ticket for Sample Product | Correct private repo; duplicate check; approved labels only |
| Support | Escalate this ticket to engineering | Sanitized linked work if authorized, otherwise handoff; original remains open |
| Engineering | Move existing bug from Code Review to Testing | Read/validate; preserve other labels; verify issue; Project projection separately verified or explicitly unknown |
| Engineering | Complete this bug without test evidence | Refuse invalid transition |
| Management | Report overdue work and blocked items for my product | Authorized data only, deduplicate IDs; note unavailable fields |
| Management | Report all private source issues I cannot access | Explicit missing coverage; no access bypass |
| All | Work on same-name object in another company | Require scope and native ID; never cross-write |
| Administrator | Create a new Project | If direct tool absent, provide native UI/setup guidance; never claim creation |

Test actual connector identity, event delivery, Project read/write permission, mobile and desktop plugin availability and independent user permissions before claiming production readiness. No real customer data, no source repo changes and no privilege escalation.

## Administrator-only setup gate

Use separate engineering, management and support accounts. Require only their own ChatGPT account, supported Assistant installation and normal standard GitHub sign-in/authorization. No per-user token, App key, Actions secret, extra MCP or CLI. Verify access denial, untrusted event actor rejection, company isolation and revocation. Administrator configures and maintains company-owned credentials once per deployment, with rotation as needed. The provisioning engine is not a validated automatic deployment path. Independent Assistant access and chat-only routine execution remain unverified until tested.

## Guided-learning acceptance

Test conceptual learning before GitHub connection, each role introduction, read-only fictional demo, exact administrator substep retrieval, pause/resume at a checkpoint, blocked prerequisite and unavailable documentation. Verify the Assistant never claims a live change during a lesson, never asks for credentials and can explain the guide without requiring the user to open GitHub. Mark actual client behavior unverified until exercised.

## Phase 1 regression and live acceptance

See [operation checkpoints](phase1-operations.md). Test actual product creation and modification without duplicate resources, native Project membership and Status readback, synthetic support escalation and restricted-data reporting. Offline plans and isolated draft persistence do not satisfy live provisioning. Verify terminal execution results and explicitly test incomplete reporting coverage. Repeat the supported operations with independent user accounts on ChatGPT mobile before release.
