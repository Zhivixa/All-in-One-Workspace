import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {parseOwnerProvisioningArgs,verifyInstallationBinding,verifyPilotIsolation,verifiedVariablePages,releaseOwnerOperationLock,ownerPilotLock} from "./workspace-owner-pilot.mjs";
import {bundlePath} from "../installer/configuration-bootstrap.mjs";
const a=["example-company","123","456","request.json"];
assert.equal(parseOwnerProvisioningArgs(a).apply,false);
assert.throws(()=>parseOwnerProvisioningArgs([...a,"--apply"]),/explicit/);
assert.equal(parseOwnerProvisioningArgs([...a,"--owner-pilot","--apply"]).ownerPilot,true);
assert.equal(parseOwnerProvisioningArgs(["example-sandbox",...a.slice(1),"--apply"]).sandbox,true);
assert.throws(()=>parseOwnerProvisioningArgs(["Zhivixa",...a.slice(1)]),/non-publisher/);
assert.throws(()=>parseOwnerProvisioningArgs(["example-company","123","456","pr:1@"+"a".repeat(40),"--owner-pilot","--apply"]),/local request/);
assert.throws(()=>parseOwnerProvisioningArgs([...a,"--apply","--owner-pilot"]),/Usage/);
const config={id:456,name:"aio-workspace-config",node_id:"C",owner:{id:123},private:true};
const registry={schemaVersion:2,organization:"example-company",organizationId:"123",systemRepositories:{config:{id:"456",nodeId:"C"}}};
const installed={schemaVersion:2,layout:"single-config",repositoryKind:"config",repositoryId:"456",organizationId:"123",version:"0.3.0",sourceCommit:"a".repeat(40)};
const x={organization:"example-company",organizationId:"123",configId:"456",config,registry,installed};
assert.equal(verifyInstallationBinding(x),true);
assert.throws(()=>verifyInstallationBinding({...x,config:{...config,owner:{id:999}}}),/scope/);
assert.throws(()=>verifyInstallationBinding({...x,installed:{...installed,layout:undefined}}),/receipt/);
assert.throws(()=>verifyInstallationBinding({...x,registry:{...registry,organization:"other"}}),/identity/);
assert.equal(verifyPilotIsolation({},new Set()),true);
assert.throws(()=>verifyPilotIsolation({AIO_PROVISIONING_ENABLED:"true"},new Set()),/enabled/);
assert.throws(()=>verifyPilotIsolation({AIO_AUTOMATIC_UPDATES_ENABLED:"true"},new Set()),/enabled/);
assert.throws(()=>verifyPilotIsolation({AIO_ACCESS_ENABLED:"true"},new Set()),/enabled/);
assert.throws(()=>verifyPilotIsolation({},new Set(["registry/sync-policy.json"])),/partial/);
for(const path of ["tools/workspace-owner-pilot.mjs","tools/run-workspace-acceptance.mjs","docs/production-acceptance.md"])assert.deepEqual(bundlePath(path),["config","core/"+path]);
console.log("Explicit owner pilot: scope, version identity, local request, isolated automation and bundle mapping passed.");

assert.deepEqual(verifiedVariablePages([{total_count:2,variables:[{name:"A",value:"1"}]},{total_count:2,variables:[{name:"B",value:"2"}]}]),{A:"1",B:"2"});
assert.throws(()=>verifiedVariablePages([{total_count:2,variables:[{name:"A",value:"1"}]}]),/Incomplete/);
assert.throws(()=>verifiedVariablePages([{total_count:2,variables:[{name:"A",value:"1"},{name:"A",value:"2"}]}]),/duplicate/);

// Exercise the executable entry point, not merely its syntax. Invalid args fail
// before any GitHub call and must return the controlled error, not a stack trace.
const cleanEnv={...process.env};
for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])delete cleanEnv[k];
const cli=spawnSync(process.execPath,[fileURLToPath(new URL("./run-workspace-acceptance.mjs",import.meta.url))],{env:cleanEnv,encoding:"utf8",timeout:10000});
assert.equal(cli.status,1);
assert.match(cli.stderr,/^ACCEPTANCE STOPPED: Usage:/);
assert.doesNotMatch(cli.stderr,/TypeError|\n\s+at /);
console.log("Acceptance executable: controlled invalid-argument exit verified without GitHub calls.");

// Exact endpoint regression: GET uses ref, DELETE uses refs; verify no lock remains.
const lockCalls=[],target="example-sandbox/aio-workspace-config",lockSha="b".repeat(40),lockRef="refs/tags/"+ownerPilotLock;
const root="repos/"+target+"/git/";
let locked=true;
const lockApi=(p,method="GET")=>{lockCalls.push([p,method]);if(p===root+"ref/tags/"+ownerPilotLock&&method==="GET")return {ref:lockRef,object:{sha:lockSha}};if(p===root+"refs/tags/"+ownerPilotLock&&method==="DELETE"){locked=false;return null}if(p===root+"matching-refs/tags/"+ownerPilotLock&&method==="GET")return locked?[{ref:lockRef}]:[];throw Error("Unexpected endpoint "+method+" "+p)};
assert.throws(()=>releaseOwnerOperationLock(lockApi,target,"c".repeat(40)),/identity changed/);assert.equal(locked,true);assert.equal(lockCalls.length,1);
lockCalls.length=0;assert.equal(releaseOwnerOperationLock(lockApi,target,lockSha),true);assert.equal(locked,false);
assert.deepEqual(lockCalls,[[root+"ref/tags/"+ownerPilotLock,"GET"],[root+"refs/tags/"+ownerPilotLock,"DELETE"],[root+"matching-refs/tags/"+ownerPilotLock,"GET"]]);
assert.throws(()=>releaseOwnerOperationLock(lockApi,"other/repo",lockSha),/scope/);
console.log("Operation lock release: exact GET/DELETE endpoints, drift denial and absence readback verified.");

// Protocol 3 rechecks only the one authoritative configuration repository.
const {verifyAcceptanceRevision}=await import("./run-workspace-acceptance.mjs");
const reads=[];const readHead=(target,config)=>{reads.push([target,config]);return {sha:"a".repeat(40)}};
verifyAcceptanceRevision(readHead,target,config,"a".repeat(40));assert.deepEqual(reads,[[target,config]]);
assert.throws(()=>verifyAcceptanceRevision(readHead,target,config,"b".repeat(40)),/revision changed/);
console.log("Acceptance final revision check uses only the single configuration repository.");
