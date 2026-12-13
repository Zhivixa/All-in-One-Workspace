# Administrator installation — generation 2 candidate

**Current version:** Template 0.3.0 / Assistant 0.3.0 candidate. Earlier generation 1 install/resume/reset commands are historical and available in Git history; they must not be used with the new system repositories.

1. Verify the approved disposable organization, owner access, base repository permission None, and absence of legacy/system repository names.
2. Run the reviewed [configuration-only installer](../installer/README.md). See [quick start](quick-start.md) for VM-free setup.
3. Select Standard for Free (also works on paid plans), or Enhanced only if supported. Choose optional modules; choose independent Automation and CI/CD runner modes. Register a dedicated runner later if needed.
4. Confirm exactly two private system repositories and the empty registry. Save immutable IDs and installation receipts privately. Do not activate Apps until the approved owner-only configuration boundary is established.
5. Use the [owner operations guide](generation-2-operations.md) to provision a registered Project/Product; no VM is required for the owner CLI. Verify actual results before creating work items.
6. Configure the [Assistant](modular-assistant.md) using an approved distribution path. Each ordinary user uses their own GitHub account; no per-user API credentials. Actual ChatGPT plugin/device distribution is deferred.
7. Optional: [runner configuration](runtime-configuration.md), synchronization App, [provisioning gateway](provisioning-gateway.md), signed updates. Each has separate live acceptance requirements.
8. Verify [release readiness](installer-release-candidate.md) before any production use. Do not assume native role grants, full automation, reset or cross-device acceptance.

No existing pilot is migrated or deleted by this installer. Restore/reconcile partial operations using private receipts; never retry blindly.

Repository-driven distribution: see [protocol 1](repository-driven-assistant.md). Local approved Assistant policy and dynamic catalog are separate from native permissions. No Marketplace or automatic installed-package rewrite; package distribution and live mobile acceptance remain pending.
