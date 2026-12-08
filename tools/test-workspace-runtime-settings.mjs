import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runnerSettings,runtimeSettings,runnerVariable,verifyRegisteredRunner,askRunner} from "./workspace-runtime-settings.mjs";
assert.equal(runtimeSettings().securityMode,"standard");
assert.equal(runnerVariable(runtimeSettings().automation),'["ubuntu-latest"]');
const a=runnerSettings("self-hosted","aio-automation","automation.internal"),b=runnerSettings("self-hosted","aio-cicd","build.internal");
assert.deepEqual(runtimeSettings({automation:a,cicd:b}).automation.labels,["self-hosted","linux","aio-automation"]);
assert.throws(()=>runtimeSettings({automation:a,cicd:a}),/separate labels/);
assert.throws(()=>runtimeSettings({automation:a,cicd:runnerSettings("self-hosted","aio-cicd","automation.internal")}),/separate hosts/);
assert.throws(()=>runnerSettings("self-hosted","linux"),/custom runner/);
assert.throws(()=>runnerSettings("self-hosted","safe-label","https://user:pass@host"),/host name|Host reference/);
assert.throws(()=>runtimeSettings({securityMode:"unknown"}),/security/);
assert.throws(()=>runtimeSettings({automation:{...a,labels:["self-hosted","linux","aio-automation","unexpected"]}}),/Noncanonical/);
assert.throws(()=>verifyRegisteredRunner([],a),/No matching/);
const online={os:"Linux",status:"online",labels:a.labels.map(name=>({name}))};
assert.equal(verifyRegisteredRunner([online],a),true);
assert.throws(()=>verifyRegisteredRunner([{...online,status:"offline"}],a),/No matching/);
assert.equal(await askRunner(async()=> "h","Automation",a).then(r=>r.mode),"hosted");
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
