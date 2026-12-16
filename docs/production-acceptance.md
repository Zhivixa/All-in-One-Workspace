# Production acceptance handoff — 0.4.0 candidate

> Latest rollout decision: finalize a limited reusable release first; independent Sandbox reader test is deferred to real-company onboarding. Read [current checkpoint](current-checkpoint.md) before following historical test sequences.

This is the shortest live path after source CI. Do not rerun accepted historical tests or reset the Sandbox repeatedly. No production certification is implied. Keep privileged automation and automatic signed updates Sandbox-only until independently accepted. The non-Sandbox local owner pilot is an explicit bounded evaluation, not general production authorization.

## One-time prerequisites (owner)
- Prepare the dedicated Automation Linux VM if desired; hosted/manual core evaluation does not require it. Keep the build runner separate and optional.
- Reconcile the existing disposable Sandbox once. Use the previously approved exact-ID cleanup plan and preserve the organization, unrelated assets . Do not automatically delete or adopt existing resources.
- Authenticate the owner locally with GitHub CLI, Node.js 20+ and organization base repository permission None. Install the immutable reviewed candidate once; choose Standard for Free, hosted or verified Automation runner, optional modules. Decline optional Apps until the initial owner acceptance is recorded.

## Single core acceptance sequence

From a local checkout of the new aio-workspace-config repository:

```sh
node core/tools/run-workspace-acceptance.mjs owner ORGANIZATION ORG_ID CONFIG_ID --fresh
```

Record the output privately. It verifies the two private system bindings, same installed version/source, valid organization policy manifest and policy, matching module selection, owner-only config, read-only policy audience, and empty registry. In the disposable Sandbox, it also checks exactly two native repositories and zero Projects/teams. It does not delete anything.

Create one request file (no sample installation data):

```json
{"kind":"product","request":{"key":"acceptance","name":"Acceptance Product","type":"software","components":{"epic-management":false,"customer-support":false,"documentation":false,"release-management":false}}}
```

Review the local owner plan once, then apply with the digest shown:

```sh
node core/tools/run-workspace-provisioning.mjs ORGANIZATION ORG_ID CONFIG_ID request.json --apply
node core/tools/run-workspace-acceptance.mjs owner ORGANIZATION ORG_ID CONFIG_ID
```

In a non-Sandbox organization use the explicit `--owner-pilot --apply` instead. This mode accepts only a local reviewed file, checks exact organization and system repository IDs, owner identity, owner-only config and read-only policy audience, matching versions, disabled privileged/automatic updates, and an exclusive GitHub ref lock. It never enables Apps, grants roles, adopts unrelated assets or bypasses approval. Confirmation is PILOT plus the displayed digest. It is not certified for unrestricted production operation. If a partial operation leaves `refs/tags/aio-owner-provisioning-lock`, retain it until the owner has reconciled actual IDs and private journal; never delete it simply to retry. Release of this internal lock after verified success does not delete a business resource.

In one registered Project, create one authorized repository-backed Issue using the actual registered route/workflow/stage/type/product labels, add it to the native Project, then change stage and finally complete/close it with evidence. Verify each meaningful transition using the same Issue number:
```sh
node core/tools/run-workspace-acceptance.mjs owner ORGANIZATION ORG_ID CONFIG_ID --issue REGISTERED_REPO_KEY ISSUE_NUMBER
```
This is a read-only current-state verifier, not a status-change service or proof of automatic synchronization. Preserve one receipt per state; verify a repeat request is rejected with no duplicate resources. On failure stop, inspect actual IDs and the journal; do not blindly retry.

## Access acceptance (owner + independent user)

Give an authorized independent user read-only policy repository access through native GitHub settings; do not grant config access. With that user's local gh session and no token overrides, use an isolated checkout of the exact reviewed public candidate source (not a copy of the protected customer config repository):
```sh
node tools/run-workspace-acceptance.mjs reader ORGANIZATION ORG_ID POLICY_ID
```
This checks the actual reader's permission, current policy snapshot and protected config denial. It does not check independent cross-organization isolation by itself. Verify that a distinct organization's private repository is inaccessible using an authorized test identity and the exact known target; do not share credentials.


## Optional capability gates
- Automation: register scoped non-root runner, activate separate Apps in Sandbox, verify one approved provisioning request, one actual scheduled projection and one denied/replayed request. No blind retries.
- Update: owner generates/retains offline Ed25519 signing key, verifies the public key, approves a reviewed exact-successor release, checks two organization snapshots, custom overlay preservation, disabled new module, owner activation and reader refresh; test forward rollback on disposable scope. Do not publish a fake stable release or expose keys.
- CI/CD: independent build runner, one authorized project Build/Test/PR/Release sample, isolated from administrative credentials; test only supported toolchains.
- Promotion: review live receipts, security/access and failure recovery, choose license and stable release authority. No production automation or general commercial/public release until accepted. Keep unverified modules/routes disabled or explicitly labeled preview.

Source tests and native readback are separate evidence. This guide and tool do not register runners, clean up resources, sign a release or certify the system automatically.

For a failed owner pilot, preserve the journal and lock. Compare exact registry and native resource IDs, classify committed vs incomplete changes and reconcile with the owner before any further write. Only after that explicit review may the owner remove the exact internal lock ref. Never use an automated broad cleanup, force-push or delete an operational resource to clear the lock. An unresolved failure is a release blocker.

## Business-first and document acceptance
For a minimal installation, skip products/projects and optionally decline the Document Center; the fresh acceptance command also recognizes a registered private Document Center. For selected onboarding, verify the exact requested Product/Project list and private repository names, and absence of public repositories. Verify document discovery using an independent reader with restricted project access. In a disposable Sandbox, separately prepare a public help-only repository, create a reviewed Wiki Home in the native UI, then publish its approved reference to public-help. Verify anonymous access and absence of private names/content. See [business-first setup](business-first-setup.md). No public content is copied or automatically published by the installer.

## Access administration — finalization scope extension

Use the existing registered Sandbox Product and private Document Center; do not reset/reinstall. From the exact reviewed candidate source use tools/run-workspace-access.mjs with a private local request file and explicit ACCESS digest. First create one acceptance reader team and grant only pull on the policy repository, Document Center and software repository. Invite the explicitly identified independent test account (do not publish email addresses); verify pending invitation separately from acceptance. After acceptance, verify membership/effective permissions and the independent reader's denied configuration and planning repositories. Use the same account for document discovery. Exercise a reviewed grant/revoke and empty-team lifecycle only within the disposable test scope. For automatic execution, deploy the matching managed assets via a reviewed owner-controlled update, create and verify the separate scoped Access App, activate the gateway and perform one native owner-approved PR preview/apply plus denial/replay check. The gateway is disabled by default and no separate VM is required for local owner acceptance. Record only sanitized outcomes; retain private receipts locally. Do not claim automatic access administration until actually verified. See [Access administration](access-administration.md).

## Rollout and migration

Preserve existing organizations and prior evidence. Validate an approved disposable fresh target and a separately reviewed migration from the previous system layout. Verify repository IDs, settings, permissions and rollback before changing an existing organization. Prior invitation sending was waived and is not live verified; independent member access remains required. No production release, permissions change or privileged automation activation without appropriate approval.
