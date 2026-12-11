# Production acceptance handoff — 0.3.0 candidate

> Latest rollout decision: finalize a limited reusable release first; independent Sandbox reader test is deferred to real-company onboarding. Read [current checkpoint](current-checkpoint.md) before following historical test sequences.

This is the shortest live path after source CI. Do not rerun accepted historical tests or reset the Sandbox repeatedly. No production certification is implied. Keep privileged automation and automatic signed updates Sandbox-only until independently accepted. The non-Sandbox local owner pilot is an explicit bounded evaluation, not general production authorization.

## One-time prerequisites (owner)
- Prepare the dedicated Automation Linux VM if desired; hosted/manual core evaluation does not require it. Keep the build runner separate and optional.
- Reconcile the existing disposable Sandbox once. Use the previously approved exact-ID cleanup plan and preserve the organization, unrelated assets and ChatGPT connector. Do not automatically delete or adopt existing resources.
- Authenticate the owner locally with GitHub CLI, Node.js 20+ and organization base repository permission None. Install the immutable reviewed candidate once; choose Standard for Free, hosted or verified Automation runner, optional modules. Decline optional Apps until the initial owner acceptance is recorded.

## Single core acceptance sequence

From a local checkout of the new aio-workspace-config repository:

```sh
node core/tools/run-workspace-acceptance.mjs owner ORGANIZATION ORG_ID CONFIG_ID --fresh
```

Record the output privately. It verifies the two private system bindings, same installed version/source, valid Assistant manifest and policy, matching module selection, owner-only config, read-only Assistant audience, and empty registry. In the disposable Sandbox, it also checks exactly two native repositories and zero Projects/teams. It does not delete anything.

Create one request file (no sample installation data):

```json
{"kind":"product","request":{"key":"acceptance","name":"Acceptance Product","type":"software","components":{"epic-management":false,"customer-support":false,"documentation":false,"release-management":false}}}
```

Review the local owner plan once, then apply with the digest shown:

```sh
node core/tools/run-workspace-provisioning.mjs ORGANIZATION ORG_ID CONFIG_ID request.json --apply
node core/tools/run-workspace-acceptance.mjs owner ORGANIZATION ORG_ID CONFIG_ID
```

In a non-Sandbox organization use the explicit `--owner-pilot --apply` instead. This mode accepts only a local reviewed file, checks exact organization and system repository IDs, owner identity, owner-only config and read-only Assistant audience, matching versions, disabled privileged/automatic updates, and an exclusive GitHub ref lock. It never enables Apps, grants roles, adopts unrelated assets or bypasses approval. Confirmation is PILOT plus the displayed digest. It is not certified for unrestricted production operation. If a partial operation leaves `refs/tags/aio-owner-provisioning-lock`, retain it until the owner has reconciled actual IDs and private journal; never delete it simply to retry. Release of this internal lock after verified success does not delete a business resource.

In one registered Project, create one authorized repository-backed Issue using the actual registered route/workflow/stage/type/product labels, add it to the native Project, then change stage and finally complete/close it with evidence. Verify each meaningful transition using the same Issue number:
```sh
node core/tools/run-workspace-acceptance.mjs owner ORGANIZATION ORG_ID CONFIG_ID --issue REGISTERED_REPO_KEY ISSUE_NUMBER
```
This is a read-only current-state verifier, not a status-change service or proof of automatic synchronization. Preserve one receipt per state; verify a repeat request is rejected with no duplicate resources. On failure stop, inspect actual IDs and the journal; do not blindly retry.

## Access and distribution acceptance (owner + independent user)

Give an authorized independent user read-only Assistant repository access through native GitHub settings; do not grant config access. With that user's local gh session and no token overrides, use an isolated checkout of the exact reviewed public candidate source (not a copy of the protected customer config repository):
```sh
node tools/run-workspace-acceptance.mjs reader ORGANIZATION ORG_ID ASSISTANT_ID
```
This checks the actual reader's permission, current Assistant snapshot and protected config denial. It does not check independent cross-organization isolation by itself. Verify that a distinct organization's private repository is inaccessible using an authorized test identity and the exact known target; do not share credentials.

Install the reviewed bootstrap package once through a supported ChatGPT path. Bind the owner-provided organization/repository IDs on web/mobile. Read a current approved skill, deny a disabled module and test a permitted operation plus a forbidden one. Capture actual version/commit and evidence. The Loader is AI-interpreted guidance; native GitHub permissions enforce access.

## Optional capability gates
- Automation: register scoped non-root runner, activate separate Apps in Sandbox, verify one approved provisioning request, one actual scheduled projection and one denied/replayed request. No blind retries.
- Update: owner generates/retains offline Ed25519 signing key, verifies the public key, approves a reviewed exact-successor release, checks two organization snapshots, custom overlay preservation, disabled new module, owner activation and reader refresh; test forward rollback on disposable scope. Do not publish a fake stable release or expose keys.
- CI/CD: independent build runner, one authorized project Build/Test/PR/Release sample, isolated from administrative credentials; test only supported toolchains.
- Promotion: review live receipts, security/access and failure recovery, choose license and stable release authority. No production automation or general commercial/public release until accepted. Keep unverified modules/routes disabled or explicitly labeled preview.

Source tests and native readback are separate evidence. This guide and tool do not install a plugin, register runners, clean up resources, sign a release or certify the system automatically.

For a failed owner pilot, preserve the journal and lock. Compare exact registry and native resource IDs, classify committed vs incomplete changes and reconcile with the owner before any further write. Only after that explicit review may the owner remove the exact internal lock ref. Never use an automated broad cleanup, force-push or delete an operational resource to clear the lock. An unresolved failure is a release blocker.

## Business-first and document acceptance
For a minimal installation, skip products/projects and optionally decline the Document Center; the fresh acceptance command also recognizes a registered private Document Center. For selected onboarding, verify the exact requested Product/Project list and private repository names, and absence of public repositories. Verify document discovery using an independent reader with restricted project access. In a disposable Sandbox, separately prepare a public help-only repository, create a reviewed Wiki Home in the native UI, then publish its approved reference to public-help. Verify anonymous access and absence of private names/content. See [business-first setup](business-first-setup.md). No public content is copied or automatically published by the installer.

## Access administration — finalization scope extension

Use the existing registered Sandbox Product and private Document Center; do not reset/reinstall. From the exact reviewed candidate source use tools/run-workspace-access.mjs with a private local request file and explicit ACCESS digest. First create one acceptance reader team and grant only pull on the Assistant, Document Center and software repository. Invite the explicitly identified independent test account (do not publish email addresses); verify pending invitation separately from acceptance. After acceptance, verify membership/effective permissions and the independent reader's denied configuration and planning repositories. Use the same account for multilingual plugin creation and document discovery. Exercise a reviewed grant/revoke and empty-team lifecycle only within the disposable test scope. For automatic execution, deploy the matching managed assets via a reviewed owner-controlled update, create and verify the separate scoped Access App, activate the gateway and perform one native owner-approved PR preview/apply plus denial/replay check. The gateway is disabled by default and no separate VM is required for local owner acceptance. Record only sanitized outcomes; retain private receipts locally. Do not claim universal plan/device support or automatic access administration until actually verified. See [Access administration](access-administration.md).

## Owner-approved rollout strategy — 2026-12-10 (US Eastern)

The owner elected not to perform a separate independent account invitation/installation test in the disposable Sandbox. Finalize the reusable Master Template first, then use it in each separately authorized existing real company organization. Independent reader and Assistant acceptance is deferred to actual organization onboarding, not waived as a security requirement and not marked passed. The prior invitation-engine test waiver remains in force. Preserve the existing Sandbox and all accepted evidence; do not create additional test users or repeat successful tests merely for finalization.

Each company receives its own two private system repositories, managed Assistant source, local configuration, module policy and independent native GitHub access. Business repositories and Projects are created only on demand. The owner grants the intended teams/users native Read on their own Assistant repository and only the required roles on operational repositories; protected configuration remains owner-only. Native membership alone does not confer every repository permission. Users connect their own GitHub identities in their own eligible ChatGPT accounts and use the organization repository's approved core/bootstrap-plugin/ files with Plugin Creator to create/activate the private loader. No manual ZIP step is required by the design; installation/activation and plan/tool availability must be verified during real onboarding. No cross-company access or centrally shared admin credential. Native UI remains the fallback.

Release next: review the immutable executable candidate and remaining limitations, choose license/distribution and release authorization, then prepare an explicitly scoped initial company installation preview (verify owner, exact organization ID, existing repository collisions and base repository permission). Do not install into any company merely because it was mentioned. The initial release should be an explicitly limited owner-pilot/preview until real user acceptance; no claim of full stable production certification. The local access mutation CLI and automated Access App remain Sandbox-only in the reviewed source. Real-company membership and grants use native GitHub administration for now; do not weaken those guards or enable unverified privileged automation. Owner local business provisioning has a separate explicit non-Sandbox owner-pilot route. Optional signed automatic updates, gateways and scheduled execution remain disabled/preview until independently accepted. The real-company reader test must verify allowed/denied access, loader creation/activation, enabled modules, document discovery and representative permitted operations before broader onboarding. No production deployment, permission or account change performed by this decision.
