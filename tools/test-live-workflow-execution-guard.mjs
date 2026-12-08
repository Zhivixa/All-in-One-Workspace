// Run against actual GitHub metadata in the source CI; no business writes.
import assert from "node:assert/strict";
import {workflowExecutionGuard} from "./workflow-execution-guard.mjs";
const current=await workflowExecutionGuard({queueMinutes:60});
assert.equal(current.allowed,true,"Actual run must be admitted: "+current.reason);
const expired=await workflowExecutionGuard({queueMinutes:5,now:()=>Date.now()+61*60000});
assert.equal(expired.reason,"QUEUE_EXPIRED");
console.log("LIVE_GUARD_METADATA_VERIFIED "+JSON.stringify({runId:current.runId,actual:current.reason,simulatedLateStart:expired.reason}));
