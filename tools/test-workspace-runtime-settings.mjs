import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runnerSettings,runtimeSettings as runtimeRaw,runnerVariable,verifyRegisteredRunner,askRunner,askModules as askRaw,moduleSelection as selectRaw,moduleEnabled as enabledRaw,validateModuleCatalog} from "./workspace-runtime-settings.mjs";
const moduleCatalog=validateModuleCatalog(JSON.parse(readFileSync(new URL("../config/workspace-modules.json",import.meta.url),"utf8")));
const runtimeSettings=x=>runtimeRaw(x,moduleCatalog),moduleSelection=x=>selectRaw(x,moduleCatalog),moduleEnabled=(x,id)=>enabledRaw(x,id,moduleCatalog),askModules=(ask,current)=>askRaw(ask,current,moduleCatalog);
assert.equal(runtimeSettings().securityMode,"standard");
assert.equal(runnerVariable(runtimeSettings().automation),'["ubuntu-latest"]');
const modules=["software-engineering","cicd-management"];
assert.equal(runtimeSettings().cicd,null);
assert.equal(moduleEnabled(runtimeSettings(),"business-management"),true);
assert.equal(moduleEnabled(runtimeSettings(),"hardware-engineering"),false);
assert.throws(()=>moduleSelection(["cicd-management"]),/dependency/);
assert.throws(()=>moduleSelection(["unknown"]),/Unknown/);
assert.throws(()=>moduleSelection(["it-management","it-management"]),/duplicate/);
assert.throws(()=>runtimeSettings({schemaVersion:1}),/migration/);
assert.deepEqual(await askModules(async()=>""),[]);
assert.equal((await askModules(async()=>"y")).length,11);
assert.deepEqual(moduleCatalog,JSON.parse(readFileSync(new URL("../config/workspace-modules.json",import.meta.url),"utf8")));
const a=runnerSettings("self-hosted","aio-automation","automation.internal"),b=runnerSettings("self-hosted","aio-cicd","build.internal");
assert.deepEqual(runtimeSettings({modules,automation:a,cicd:b}).automation.labels,["self-hosted","linux","aio-automation"]);
assert.throws(()=>runtimeSettings({modules,automation:a,cicd:a}),/separate labels/);
assert.throws(()=>runtimeSettings({modules,automation:a,cicd:runnerSettings("self-hosted","aio-cicd","automation.internal")}),/separate hosts/);
assert.throws(()=>runnerSettings("self-hosted","linux"),/custom runner/);
assert.throws(()=>runnerSettings("self-hosted","safe-label","https://user:pass@host"),/host name|Host reference/);
assert.throws(()=>runtimeSettings({securityMode:"unknown"}),/security/);
assert.throws(()=>runtimeSettings({automation:{...a,labels:["self-hosted","linux","aio-automation","unexpected"]}}),/Noncanonical/);
assert.throws(()=>verifyRegisteredRunner([],a),/No matching/);
const online={os:"Linux",status:"online",labels:a.labels.map(name=>({name}))};
assert.equal(verifyRegisteredRunner([online],a),true);
assert.throws(()=>verifyRegisteredRunner([{...online,status:"offline"}],a),/No matching/);
assert.equal(await askRunner(async()=> "h","Automation",a).then(r=>r.mode),"hosted");
assert.throws(()=>runtimeSettings({automation:a,cicd:b}),/requires enabled/);
assert.deepEqual(runtimeSettings({modules}).cicd,runnerSettings());
assert.equal(runnerVariable(null),"[]");
console.log("Runtime policy: standard default, hosted/self-hosted, isolated labels and hosts, no URL secrets, online runner check passed.");

// Verify that installed workflow routing consumes the settings and separates key scope.
const workflow=p=>readFileSync(new URL("../starter/system/"+p,import.meta.url),"utf8");
for(const p of ["aio-workspace-provisioning.yml","aio-workspace-sync.yml","aio-workspace-request-preview.yml","aio-system-update-check.yml"]){
 const y=workflow(p);assert.ok(y.includes("vars.AIO_AUTOMATION_RUNNER"));assert.ok(y.includes("vars.AIO_RUNTIME_READY"));
}
const y=workflow("aio-workspace-provisioning.yml"),standard=y.slice(y.indexOf("  apply-standard:"),y.indexOf("  apply-enhanced:")),enhanced=y.slice(y.indexOf("  apply-enhanced:"));
assert.ok(standard.includes("AIO_PROVISIONING_REPOSITORY_KEY")&&!standard.includes("environment:")&&!standard.includes("secrets.AIO_PROVISIONING_PRIVATE_KEY"));
assert.ok(enhanced.includes("environment: aio-provisioning")&&enhanced.includes("secrets.AIO_PROVISIONING_PRIVATE_KEY")&&!enhanced.includes("AIO_PROVISIONING_REPOSITORY_KEY"));
console.log("Workflow routing and independent secret paths passed.");

const expanded={...moduleCatalog,optional:[...moduleCatalog.optional,{id:"accounting",name:"Accounting",requires:[]}]};
assert.equal(enabledRaw(runtimeRaw({},expanded),"accounting",expanded),false);
assert.equal(enabledRaw(runtimeRaw({modules:["accounting"]},expanded),"accounting",expanded),true);
assert.throws(()=>validateModuleCatalog({...expanded,optional:[...expanded.optional,{id:"invalid",name:"Invalid",requires:["missing"]}]}),/dependency/);
assert.throws(()=>validateModuleCatalog({...expanded,defaultOptional:["accounting"]}),/disabled/);

// Installer UX: Enter preserves existing defaults and prompt text explains them.
const runnerPrompts=[];assert.deepEqual(await askRunner(async p=>{runnerPrompts.push(p);return ""},"Automation"),runnerSettings());assert.match(runnerPrompts[0],/Press Enter for H/);
const selfPrompts=[];assert.deepEqual(await askRunner(async p=>{selfPrompts.push(p);return ""},"Automation",a),a);assert.match(selfPrompts[0],/Press Enter for S/);assert.match(selfPrompts[1],/aio-automation/);assert.match(selfPrompts[2],/keep automation.internal/);
const freshSelfAnswers=["s","",""];assert.deepEqual(await askRunner(async()=>freshSelfAnswers.shift(),"Automation"),runnerSettings("self-hosted","aio-automation",""));
const modulePrompts=[];assert.deepEqual(await askModules(async p=>{modulePrompts.push(p);return ""}),[]);assert.ok(modulePrompts.every(p=>p.includes("Press Enter for No (default)")));
