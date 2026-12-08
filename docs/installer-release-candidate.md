# Installer release candidate — readiness review

**Status: review candidate, not a production release.** Published baseline: Template 0.2.0 / Assistant 0.1.3 preview. Candidate Assistant 0.1.4 remains a private pilot; its publication or Marketplace synchronization is not approved by this installer review.

## Reviewed revisions

| Component | Immutable revision |
| --- | --- |
| Tested candidate / launchers | `ad97cf9e1c9607886ac2e05ddcb8816c5324a101` |
| Shared installer engine | `0f4b08523521448b2c50392ae5ebe4166b118039` |
| Default fresh-install template source | `14c6adb404db3325de39be72b04ed664e59af275` |
| Existing installations | Retain the recorded, verified original source commit |

Native [CI 47976399989](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47976399989) passed Windows, Ubuntu and macOS. It includes real-clock expiry (one-minute test deadline; no business writes), metadata smoke, guard regressions, installer and product regressions, and launcher syntax checks. Documentation-only commits do not change these tested executable bytes. Previous operator Windows installation and repeat resource idempotency were accepted on earlier pins; a complete fresh deployment of the current guarded pin is not yet accepted.

## Release notes

- Shared PowerShell/Bash installer with explicit target identity, immutable pins, repeat deployment, and read-only reset/redeployment plans. Destructive modes require separate reviewed approval.
- Canonical labels and workflow policy, native Project projection with readback, and restricted sandbox product provisioning.
- Optional, owner-activated sandbox synchronization with a private, scope-restricted GitHub App. Existing synchronization upgrade retains the App, secret, registry and grant. Tested live: fresh authorization, denial of a rerun, supersession of an older same-revision instance, and no-delta reconciliation.
- Shared Execution Guard for queue validity, mutation deadlines and replay protection. Existing mutation-specific concurrency groups remain in place. CI checkout uses the immutable v6.0.2 pin (Node.js 24).
- Assistant operation-contract additions are private-pilot source changes only.

## Installed workflow dependency compatibility

The installed synchronization workflow and its three changed guard/runner modules were independently read back and matched the exact guarded source blobs. The three starter workflow files also match the default guarded source revision and still use checkout v4. The installer recognizes exact immutable bundles for upgrade and reset; changing just the deployed checkout SHA would introduce unknown drift. Leave these assets unchanged in this candidate. A separate versioned migration must recognize the complete previous and new bundles, preserve the original installation marker, pause and verify active writers, perform exact atomic changes and readback, and test reset compatibility and repeat upgrade. No manual patch of an active workflow or secret migration is authorized. The source CI dependency update is not a deployed dependency update.

## Acceptance and promotion gates

| Gate | State |
| --- | --- |
| Candidate cross-platform CI | Verified |
| Existing Windows deployment and resource idempotency | Verified on prior reviewed pins |
| Guarded existing sync upgrade, replay and supersession | Verified in restricted Sandbox |
| Real-clock execution deadline | Verified in read-only CI |
| Real provider-stuck queue recovery | Not verified; legacy queued audit remains unresolved |
| Current pinned fresh-install and App manifest acceptance | Pending |
| Reset/redeploy destructive acceptance | Blocked; preserve active-run and inventory protections |
| Linux/macOS local installation | Deferred; not certified |
| Independent roles, devices and mobile | Pending |
| Installed workflow checkout migration | Pending separately versioned migration |
| Public-content / private-pilot distribution review | Pending before promotion |
| Production release | Not approved or certified by these tests |

Do not recreate an organization or bypass active-run guards to clear a stuck provider record. Resolve through the owner/Support path and repeat the read-only reset preview. Continue independent non-destructive acceptance while blocked. Do not change `release.json` to a verified production status or publish the private Assistant merely by merging installer work. The candidate plugin manifest is 0.1.4; published baseline metadata remains 0.1.3 until the appropriate distribution gate. Before promotion review the full candidate delta for environment-specific identifiers and private pilot material, reconcile release metadata and validate the intended public scope. Keep the current main branch available as the published preview.

## Rollback boundary

For a local launcher problem, use the previously reviewed launcher and the installation's recorded source pin after checking compatibility. Do not treat a source rollback as a rollback of live GitHub resources; do not blindly revert workflow files, grants or secrets. Reconcile live state and use an approved exact-bundle migration. Preserve all receipts.

## Migration implementation checkpoint

The candidate now implements the exact synchronization checkout-v2 transformation in the shared engine, including recognition of legacy, guarded-v1 and v2 bundles, repeat/no-op behavior and reset retirement of the actual reviewed bytes. The existing owner-only upgrade path is reused. No live application yet; other installed workflows and old source pins remain unchanged. The earlier launcher/engine table remains the previous accepted candidate until this new engine passes CI and new launchers are pinned.
