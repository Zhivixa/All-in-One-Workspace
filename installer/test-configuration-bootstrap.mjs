import assert from "node:assert/strict";
import {parseConfigurationArgs,systemInventoryPlan,bundlePath,resetRegistryPlan,resetTeamPlan,retryableRead,documentRecoveryTools} from "./configuration-bootstrap.mjs";
const args=["--organization","example-sandbox","--organization-id","123"];
assert.equal(parseConfigurationArgs(args).apply,false);assert.equal(parseConfigurationArgs([...args,"--apply"]).apply,true);
for(const flag of ["--deploy","--setup-sync","--redeploy"])assert.throws(()=>parseConfigurationArgs([...args,flag]),/Unsupported/);
assert.deepEqual(systemInventoryPlan([]).map(x=>x.name),["aio-workspace-config"]);
assert.equal(systemInventoryPlan([{name:"unrelated"}]).length,1);
for(const n of ["company-config","aio-workspace-config","aio-workspace-policy"])assert.throws(()=>systemInventoryPlan([{name:n}]),/No adoption/);
assert.equal(bundlePath("examples/company.example.json"),null);
assert.equal(bundlePath("tools/activate-sandbox-project-sync.mjs"),null);
assert.deepEqual(bundlePath("starter/system/aio-system-update-check.yml"),["config",".github/workflows/aio-system-update-check.yml"]);
assert.deepEqual(bundlePath("tools/workspace-update-plan.mjs"),["config","core/tools/workspace-update-plan.mjs"]);
assert.deepEqual(bundlePath("starter/system/aio-workspace-sync.yml"),["config",".github/workflows/aio-workspace-sync.yml"]);
assert.deepEqual(bundlePath("tools/run-workspace-provisioning.mjs"),["config","core/tools/run-workspace-provisioning.mjs"]);
assert.equal(bundlePath("starter/actions/provision-company-repositories.yml"),null);
assert.deepEqual(bundlePath("starter/system/aio-workspace-request-preview.yml"),["config",".github/workflows/aio-workspace-request-preview.yml"]);
assert.deepEqual(bundlePath("tools/workspace-request-intake.mjs"),["config","core/tools/workspace-request-intake.mjs"]);
assert.deepEqual(bundlePath("tools/run-workspace-request-preview.mjs"),["config","core/tools/run-workspace-request-preview.mjs"]);
assert.deepEqual(bundlePath("starter/system/aio-workspace-provisioning.yml"),["config",".github/workflows/aio-workspace-provisioning.yml"]);
for(const path of ["workspace-gateway-policy.mjs","workspace-gateway-broker.mjs","workspace-gateway-event.mjs","run-workspace-gateway.mjs","run-workspace-gateway-activation.mjs"])assert.deepEqual(bundlePath("tools/"+path),["config","core/tools/"+path]);
for(const path of ["tools/run-workspace-runtime-config.mjs","docs/runtime-configuration.md","starter/ci/dotnet-ci.yml"])assert.deepEqual(bundlePath(path),["config","core/"+path]);

assert.deepEqual(bundlePath("tools/workspace-runtime-settings.mjs"),["config","core/tools/workspace-runtime-settings.mjs"]);
assert.deepEqual(bundlePath("config/workspace-modules.json"),["config","core/config/workspace-modules.json"]);

assert.deepEqual(bundlePath("policy/repository-manifest.json"),["config","core/references/repository-manifest.json"]);
assert.deepEqual(bundlePath("policy/operating-contract.md"),["config","core/references/operating-contract.md"]);

// Check the complete local source mapping, not just individual fixtures.
import {readdirSync,readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {join,relative,sep} from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url));
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.name===".git"?[]:e.isDirectory()?files(join(dir,e.name)):e.isFile()?[join(dir,e.name)]:[])}
const mapped={config:new Set()};
for(const absolute of files(root)){const path=relative(root,absolute).split(sep).join("/"),dest=bundlePath(path);if(!dest)continue;for(const kind of [dest[0]]){assert.ok(!mapped[kind].has(dest[1]),"Duplicate destination "+dest[1]);mapped[kind].add(dest[1]);}}
for(const kind of ["config"]){assert.ok(mapped[kind].has("core/config/workspace-modules.json"));assert.ok(mapped[kind].has(".github/workflows/aio-system-update-check.yml"));assert.ok([...mapped[kind]].every(p=>p.startsWith("core/")||p.startsWith(".github/workflows/")));}
assert.ok(mapped.config.has("core/tools/run-workspace-provisioning.mjs"));assert.ok(mapped.config.has("core/references/repository-manifest.json"));assert.ok(mapped.config.has("core/references/operating-contract.md"));
console.log("Complete source inventory maps to one native configuration bundle.");

const ro={organization:"example-sandbox",organizationId:"123"};
const rr={schemaVersion:2,organization:"example-sandbox",organizationId:"123",systemRepositories:{config:{id:"456",name:"aio-workspace-config",nodeId:"R1"}},repositories:{},projects:{},teams:{}};
const receipt={schemaVersion:2,repositoryKind:"config",organizationId:"123",repositoryId:"456",sourceCommit:"a".repeat(40)};
const repo={id:456,name:"aio-workspace-config",node_id:"R1",owner:{id:123,login:"example-sandbox"},permissions:{admin:true},private:true,visibility:"private"};
assert.equal(parseConfigurationArgs([...args,"--reset"]).reset,true);
assert.equal(resetRegistryPlan(ro,rr,receipt,[repo],[],[]).repositories[0].id,"456");
assert.throws(()=>resetRegistryPlan({...ro,organization:"production"},rr,receipt,[repo],[],[]),/disposable/);
assert.throws(()=>resetRegistryPlan(ro,rr,receipt,[repo,{...repo,id:999}],[],[]),/Unregistered/);
assert.throws(()=>resetRegistryPlan(ro,rr,receipt,[{...repo,node_id:"wrong"}],[],[]),/identity/);
assert.throws(()=>resetRegistryPlan(ro,rr,receipt,[repo],[{id:"unregistered"}],[]),/Project/);
assert.throws(()=>resetRegistryPlan(ro,rr,receipt,[repo],[],[{}]),/Teams/);
assert.throws(()=>resetRegistryPlan(ro,rr,{...receipt,repositoryId:"999"},[repo],[],[]),/receipt/);
console.log("Configuration reset registry and scope tests passed.");

const legacy={...rr,systemRepositories:{...rr.systemRepositories,legacy:{id:"457",name:"aio-workspace-legacy",nodeId:"R2"}},documentation:{publicHub:{id:"458",name:"public-help",nodeId:"R3"}},projects:{fixture:{id:"P1",number:1,title:"Fixture"}}};
const extra={...repo,id:457,name:"aio-workspace-legacy",node_id:"R2"};
const hub={...repo,id:458,name:"public-help",node_id:"R3",visibility:"public",private:false};
const prj={id:"P1",number:1,title:"Fixture",public:false,updatedAt:"2026-12-16"};
assert.deepEqual(resetRegistryPlan(ro,legacy,receipt,[repo,extra,hub],[prj],[]).repositories.map(x=>x.id),["457","458","456"]);
assert.throws(()=>resetRegistryPlan(ro,legacy,receipt,[repo,extra,{...hub,private:true}],[prj],[]),/visibility/);
assert.throws(()=>resetRegistryPlan(ro,legacy,receipt,[repo,extra,hub],[{...prj,public:true}],[]),/Project/);

const parent={id:"88",nodeId:"T88",slug:"parent",name:"Parent",privacy:"closed",parentId:null,members:[{id:"12",login:"owner",role:"maintainer"}],repositories:[{id:"456",name:"example-sandbox/aio-workspace-config"}]};
const child={...parent,id:"89",nodeId:"T89",slug:"child",name:"Child",parentId:"88"};
const withTeams=resetRegistryPlan(ro,rr,receipt,[repo],[],[parent,child]);
assert.deepEqual(withTeams.teams.map(t=>[t.id,t.registered]),[["89",false],["88",false]]);
assert.equal(resetRegistryPlan(ro,{...rr,teams:{parent:{id:"88",slug:"parent"}}},receipt,[repo],[],[parent]).teams[0].registered,true);
assert.throws(()=>resetRegistryPlan(ro,rr,receipt,[repo],[],[{...parent,repositories:[{id:"999"}]}]),/unreviewed/);
assert.throws(()=>resetRegistryPlan(ro,rr,receipt,[repo],[],[child]),/hierarchy/);
assert.throws(()=>resetRegistryPlan(ro,{...rr,teams:{missing:{id:"90"}}},receipt,[repo],[],[parent]),/Registered team/);
assert.throws(()=>resetTeamPlan([{...parent,members:[{id:"12",login:"x",role:"unknown"}]}],{},[{id:"456"}]),/membership/);
console.log("Legacy sandbox team planning tests passed.");

assert.equal(parseConfigurationArgs([...args,"--resume-document-center"]).resumeDocumentCenter,true);
assert.throws(()=>parseConfigurationArgs([...args,"--reset","--resume-document-center"]),/Choose reset or resume/);
assert.equal(typeof (await import("../tools/run-workspace-document-center.mjs")).runDocumentCenter,"function");
assert.equal(typeof (await import("../tools/run-workspace-provisioning.mjs")).runProvisioning,"function");
console.log("Business setup entry points import without launching a child CLI.");

assert.equal(retryableRead(["api","--method","GET","user"],"connectex: timeout"),true);
assert.equal(retryableRead(["api","user"],"HTTP 503"),true);
assert.equal(retryableRead(["api","--method","POST","repos"],"timeout"),false);
assert.equal(retryableRead(["api","--method","DELETE","repos"],"HTTP 503"),false);
assert.equal(retryableRead(["api","user"],"HTTP 403"),false);
assert.equal(documentRecoveryTools.length,5);
for(const p of documentRecoveryTools)assert.deepEqual(bundlePath("tools/"+p),["config","core/tools/"+p]);
