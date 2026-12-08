# Installer release candidate — readiness review

**Status: review candidate, not a production release.** Published baseline: Template 0.2.0 / Assistant 0.1.3 preview. Candidate Assistant 0.1.4 remains a private pilot; its publication or Marketplace synchronization is not approved by this installer review.

## Reviewed revisions

| Component | Immutable revision |
| --- | --- |
| Tested candidate / launchers | `b74869746d8494c80b208421a57345c480bc6a54` |
| Shared installer engine | `e630781e656efb42ce7f0e4e1dfc61669d103f7c` |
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

All nine installed synchronization bundle files independently matched the guarded immutable source. The versioned engine recognizes the exact original workflow blob and derives its checkout-v6.0.2 variant; the existing guarded install changes one workflow file only. Legacy-to-guarded v2 changes four files. Repeat v2 is a no-op; unknown drift is rejected. Reset recognizes both exact variants. The original installation marker, registry, App, secret and grant are preserved. Other starter workflows and old pinned sources remain unchanged. The authenticated owner CLI has applied the migration successfully in the existing Sandbox; do not manually patch the workflow or bypass writer/active-run checks.

## Acceptance and promotion gates

| Gate | State |
| --- | --- |
| Candidate cross-platform CI | Verified |
| Existing Windows deployment and resource idempotency | Verified on prior reviewed pins |
| Guarded existing sync upgrade, replay and supersession | Verified in restricted Sandbox |
| Real-clock execution deadline | Verified in read-only CI |
| Real provider-stuck queue recovery | Not verified; old repository removed during independent cleanup |
| Current pinned fresh-install and App manifest acceptance | Pending |
| Reset/redeploy destructive acceptance | Pending on fresh installation; independent cleanup is not Reset acceptance |
| Linux/macOS local installation | Deferred; not certified |
| Independent roles, devices and mobile | Pending |
| Installed workflow checkout migration | Verified live for existing guarded synchronization |
| Public-content / private-pilot distribution review | Targeted 72-file current-tree screening complete; broader security/history and distribution review pending |
| Production release | Not approved or certified by these tests |

Do not recreate an organization or bypass active-run guards to clear a stuck provider record. Resolve through the owner/Support path and repeat the read-only reset preview. Continue independent non-destructive acceptance while blocked. Do not change `release.json` to a verified production status or publish the private Assistant merely by merging installer work. The candidate plugin manifest is 0.1.4; published baseline metadata remains 0.1.3 until the appropriate distribution gate. Before promotion review the full candidate delta for environment-specific identifiers and private pilot material, reconcile release metadata and validate the intended public scope. Keep the current main branch available as the published preview.

## Rollback boundary

For a local launcher problem, use the previously reviewed launcher and the installation's recorded source pin after checking compatibility. Do not treat a source rollback as a rollback of live GitHub resources; do not blindly revert workflow files, grants or secrets. Reconcile live state and use an approved exact-bundle migration. Preserve all receipts.

## Migration implementation checkpoint

The candidate now implements the exact synchronization checkout-v2 transformation in the shared engine, including recognition of legacy, guarded-v1 and v2 bundles, repeat/no-op behavior and reset retirement of the actual reviewed bytes. The existing owner-only upgrade path is reused. Live migration accepted; other installed workflows and old source pins remain unchanged. Native [CI 47978658800](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47978658800) at launcher revision `b74869746d8494c80b208421a57345c480bc6a54` completed successfully on Windows, Ubuntu and macOS. All three job logs independently report exact legacy/v1/v2 recognition, one-file upgrade, repeat/no-op, drift rejection and reset recognition passed. Earlier run 47978393613 exposed Windows checkout CRLF conversion in the test fixture; the fixture is normalized to canonical Git blob LF only in the test, and production hash validation remains strict. The owner applied the versioned checkout-v2 migration in the designated private Sandbox. Independent GitHub connector comparison of the before/after bootstrap revisions confirms exactly one changed file (the synchronization workflow; one line replaced). The new manual run completed successfully using the pinned checkout v6.0.2; all operational steps ran, including guard admission, administrator activation, restricted App token creation and reconciliation. Actual job logs report AUTHORIZED, VERIFIED and changes=[]; no Node.js 20 deprecation warning was found in the inspected log. The original source pin, registry and synchronization configuration are unchanged by this commit. Private run identifiers remain in the authorized environment; no additional migration or rerun is necessary. This does not establish a live repeat installer application, a scheduled trigger, or fresh App registration.

## Public-content screening checkpoint

Targeted public-content screening covered all 72 changed text files at candidate revision 6552dcb7f2d0d428fe9a679695e0a211503e9959: known private Sandbox names/identifiers, GitHub token formats and PEM private-key markers. The only match was a synthetic short PEM placeholder in the manifest unit test. This is a scoped current-tree pattern check, not comprehensive secret detection, Git history review, licensing review or distribution approval. Historical commits were not rewritten.

## Remaining operator-only acceptance

Do not repeat existing owner synchronization or guard tests. A current-pin fresh deployment/manifest test uses the same disposable organization after the separately approved cleanup recorded below. Do not create another organization automatically. If such a target is available, run the reviewed Windows launcher in interactive mode, verify the exact organization, accept deployment with validation, and opt into the automatic synchronization pilot. Approve App registration and installation only on the two displayed repositories. Record actual deployment/registry receipts, terminal validation and reconciliation results; never share a PEM or token. The previously accepted Windows deployment is historical evidence, not proof of the new fresh-install source pin.

Independent role/device sessions follow the existing [acceptance guide](../plugins/aio-workspace-assistant/references/acceptance-guide.md). Observe a real scheduled synchronization event without dispatching a new manual run. The unresolved legacy audit must be resolved through GitHub Support before any destructive reset review. Do not bypass that guard. No rollout to other company organizations and no marketplace update is authorized by this checkpoint.

## Independent cleanup and fresh installation checkpoint

On 2026-12-07 US Eastern, the owner performed the separately approved permanent cleanup of the existing disposable organization using the local cleanup utility, not the Installer Reset mode. The terminal receipt reports PURGE VERIFIED: 11 repositories, 9 Projects and 4 teams removed, zero remaining in each category, organization preserved. The previous private bootstrap is no longer accessible to the connector (404), consistent with its deletion; the Project/team counts are based on the operator receipt, not independent connector inventory. Local evidence exports preceded deletion; these are not full restore backups. The legacy queued audit repository was removed, but the underlying provider queue issue was not resolved or certified. No production resources were targeted. Old synchronization App registration is a separate manual owner action, not deleted or verified by the cleanup utility. Preserve unrelated integrations. The approved next step is a fresh guarded installation in the same now-cleared organization, not a second organization. Use launcher revision b74869746d8494c80b208421a57345c480bc6a54, verify target identity, and opt into the synchronization pilot. Accept new App registration and exact repository scope only after the old test App registration is removed. Installer Reset/redeploy acceptance remains pending and must be tested separately on the fresh installation.

## Fresh installation and installation scope correction

Fresh Windows deployment in the cleared disposable organization verified the current guarded template pin, 10 repositories, 4 teams, 8 Projects and terminal bootstrap validation. New private App manifest registration succeeded; initial installation verification stopped on the previous exact-selected-only restriction. The owner resumed with the existing registered App and corrected access, without redeploying resources. Independent job log verification confirms AUTHORIZED and VERIFIED with MEMBERSHIP_ADDED, STATUS_UPDATED and PRODUCT_UPDATED. Do not repeat these accepted deployment/registration/reconciliation tests. Scheduled event, independent roles, Installer Reset/redeploy and final promotion remain separate gates.

Owner-approved installation scope correction: accept either all or selected repository installation modes on the exact organization with unchanged App permissions. Explicitly request a verification token using registry-bound repository IDs and verify exactly those repositories, then revoke it. Existing runtime workflow token scoping and per-issue/project grants remain unchanged. This does not enable arbitrary product synchronization or broaden the existing installed App automatically. All-repository installation allows the App key to mint broader tokens; protect the private key and restricted bootstrap writer boundary. Candidate native CI and live all-repository acceptance remain pending.
