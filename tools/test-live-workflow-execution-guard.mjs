// Run against actual GitHub metadata in the source CI; no business writes.
import assert from "node:assert/strict";
import {setTimeout as delay} from "node:timers/promises";
import {workflowExecutionGuard,requireWorkflowWrite} from "./workflow-execution-guard.mjs";
const current=await workflowExecutionGuard({queueMinutes:60});
assert.equal(current.allowed,true,"Actual run must be admitted: "+current.reason);
const expired=await workflowExecutionGuard({queueMinutes:5,now:()=>Date.now()+61*60000});
assert.equal(expired.reason,"QUEUE_EXPIRED");
console.log("LIVE_GUARD_METADATA_VERIFIED "+JSON.stringify({runId:current.runId,actual:current.reason,simulatedLateStart:expired.reason}));

 // Controlled real-time deadline: use the actual Actions API and real clock.
 // This CI job has no business credential and performs no business mutations.
 const short=await workflowExecutionGuard({queueMinutes:60,executionMinutes:1});
 assert.equal(short.allowed,true);
 const env={...process.env,AIO_EXECUTION_DEADLINE:String(short.deadline)};
 const options={env,queueMinutes:60,executionMinutes:1};
 assert.equal((await requireWorkflowWrite(options)).reason,"AUTHORIZED");
 await delay(Math.max(0,short.deadline-Date.now())+1000);
 assert.equal((await workflowExecutionGuard({...options,mode:"write"})).reason,"EXECUTION_EXPIRED");
 await assert.rejects(requireWorkflowWrite(options),/EXECUTION_EXPIRED/);
 console.log("LIVE_GUARD_DEADLINE_VERIFIED "+JSON.stringify({runId:short.runId,expiredWrite:"EXECUTION_EXPIRED",businessWrites:0,realClock:true,executionMinutes:1}));
