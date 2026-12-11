# Verification index and defect register

As of 2026-12-10 US Eastern. This condensed index points to [chronological acceptance records](acceptance-records.md); detailed earlier evidence remains there and in Git history. Result labels distinguish source/regression, live scoped, recovery and pending. No raw private logs or resource identifiers here.

| ID | Capability / procedure | Verified result and evidence | Boundary |
| --- | --- | --- | --- |
| V01 | Legacy installer deploy and repeat | AC-001/002: Windows native deployment; repeated 10 repositories, 4 teams, 8 Projects; unchanged registered IDs | Historical generation, not current live Unix install |
| V02 | Legacy reset preview | AC-005a–c: read-only scope/owner membership and blockers | Destructive installer reset unverified; later separate cleanup not reset success |
| V03 | Legacy work item and support handoff | AC-003 and support-to-engineering checkpoint: canonical software lifecycle and sanitized linked support/engineering issue | Owner, historical scope; not independent roles |
| V04 | Legacy native projection, label migration and audit | Native Project GraphQL apply/no-delta, additive 50-label migration and audit; see detailed records | Historical scoped fixture; no broad live role certification |
| V05 | Workflow execution guard | [47970226411](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47970226411), [47971355559](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/47971355559); historical live guarded sync/replay/no-delta/checkout migration | Actual metadata + simulated late clock, not all new-generation scheduled runs |
| V06 | Generation 2 module and loader | 16 modules/40 skills; owner private loader package updated 0.1.4 → 0.3.0 and matching bootstrap; [48416408656](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/48416408656) three-OS | Owner update only; independent fresh install, entitlement, web/mobile pending |
| V07 | Minimal two-repository install | Owner fresh read-only SYSTEM_BINDINGS, DOCUMENT_BINDINGS, FRESH_REGISTRY, REGISTERED_NATIVE_RESOURCES verified; subsequent corrected exit verified | Standard/manual, no ready runner; initial CLI exit defect D03 |
| V08 | Product provisioning | One software product, two repos, two Projects, canonical labels and fields verified after journal-bound recovery; [48681299882](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/48681299882) three-OS | Narrow recovery, not clean uninterrupted provisioning or generic crash recovery |
| V09 | Registered work item | Owner native membership/Product/Status: To Do/open → In Progress/open → Done/closed, all read-only acceptance VERIFIED; independent closed state and labels | Manual; no automatic current-generation projection |
| V10 | Hybrid docs | Private center and public-only hub/guide; anonymous Wiki Home content/hash checked by publisher; registry/repository readback and no lock | Independent reader discovery and Wiki edit restrictions pending |
| V11 | Team creation | Owner ACCESS_RESULT VERIFIED, closed team identity confirmed natively; subsequent lock error D05 recovered | No repeated creation; connector cannot directly enumerate teams |
| V12 | Team grants and lock lifecycle | Three native Read grants, ACCESS NATIVE RESULT and ACCESS VERIFIED each; retained lock reconciled, independent absent-lock readback | Actual independent reader effective access not yet tested |
| V13 | Access source and installer | [48711406631](https://github.com/Zhivixa/All-in-One-Workspace/actions/runs/48711406631), executable `1c2a46cd5432c4c71f8fb561980f7f6c04c4a536`: all three OS passed; typed requests, scoped identity/App/digest and lock regressions | Not all 13 operations live verified; gateway not activated |

## Defects and recovery decisions

| ID | Observation | Resolution and evidence | Remaining limit |
| --- | --- | --- | --- |
| D01 | Legacy Actions queued/no jobs; normal cancel said completed, force-cancel HTTP 409 | Fresh read-only recovery controls passed; later separate authorized cleanup. Historical provider incident correlation recorded. | Exact original root cause not established; never mark stuck/cancelled job passed. |
| D02 | Case-sensitive GitHub identity/URL comparisons rejected legitimate capitalization | Corrected case-insensitive name matching while keeping numeric identity/privacy/access checks; later owner acceptance and CI passed. | Do not relax IDs or permissions. |
| D03 | Fresh acceptance printed VERIFIED then TypeError from synchronous main().catch | Async entry point and process-level regression; subsequent owner acceptance exited normally. | No need to repeat fresh setup solely for exit defect. |
| D04 | Product provisioning stopped on starter docs/README.md hash mismatch | Subsequent exact tree/file hashes matched; narrow original-journal recovery preserved repos/first Project, finished registration, released lock and passed acceptance. | Cause unknown. No blind retry, hash bypass or generic recovery claim. |
| D05 | Team creation result verified, then HTTP 404 during lock release | GET ref vs DELETE refs corrected in both execution routes; release absence readback and mutation receipt logging added. Recovery verified; three later live grants ended successfully; all OS CI passed. | Scope is verified lock lifecycle; other operations still need their own evidence. |
| D06 | Connector create Issue UNKNOWN / unsupported org-team APIs | Read actual inventory before retry; owner native CLI created fixture; connector readback verified Issue. Organization-team grant evidence via owner native CLI. | Connector does not acquire owner shell or arbitrary REST/GraphQL capability. |

## Open acceptance

Invitation sending is waived by the owner and not live verified. Remaining: independent membership/effective access, role changes, grant/revoke and inherited access, empty-team update/delete, actual ordinary-user access denial, viewer-scoped docs, Wiki edit restriction, separate-account Assistant creation/activation/Free/web/mobile, reviewed managed upgrade and real native Actions access gateway, other privileged/signed automation and stable release. Do not mark these complete on the basis of mocked policies or successful owner tests. See [current checkpoint](current-checkpoint.md).

## Owner-approved invitation test waiver — 2026-12-10 (US Eastern)

The owner explicitly elected to skip the live invitation-sending test and proceed to independent-user acceptance, assuming the invitation feature will work. Status: WAIVED / NOT LIVE VERIFIED, not Passed. No invitation was sent by the Assistant and no acceptance or membership is inferred. Existing source regression coverage remains valid. Actual reader membership and scoped effective access are still prerequisites to independent Assistant acceptance; the owner may arrange them through native GitHub without treating onboarding as a test of the invitation engine. Do not repeat the waived test unless the owner reopens it or a relevant defect requires review. Other access lifecycle and automation gates retain their existing status. No permissions, runtime assets or credentials changed.
