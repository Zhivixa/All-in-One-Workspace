#!/usr/bin/env node
// Owner-managed settings update. No remote login, runner installation or secret migration.
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import * as n from "./workspace-native.mjs";
import {inspectPublication,publishPolicy} from "./run-workspace-assistant-publish.mjs";
import {runtimeSettings,askRunner,askModules,moduleEnabled,runnerVariable,verifyRegisteredRunner} from "./workspace-runtime-settings.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},pretty=x=>JSON.stringify(x,null,2)+"\n";
async function ask(p){const r=createInterface({input:stdin,output:stdout});try{return (await r.question(p)).trim()}finally{r.close()}}
function runners(target){const pages=JSON.parse(n.gh(["api","--hostname","github.com","--paginate","--slurp","repos/"+target+"/actions/runners?per_page=100"]));check(Array.isArray(pages)&&pages.every(p=>Array.isArray(p.runners)),"Incomplete runner inventory");return pages.flatMap(p=>p.runners)}
function active(target){return ["queued","in_progress","waiting","pending","requested"].some(status=>n.api("repos/"+target+"/actions/runs?status="+status+"&per_page=1").total_count>0)}
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use authenticated owner CLI without token overrides");
 const [org,orgId,configId,...rest]=process.argv.slice(2);
 const apply=rest.at(-1)==="--apply";if(apply)rest.pop();const buildKey=rest[0]==="--build-repository"&&rest.length===2?rest[1]:null;
 check(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(org??"")&&[orgId,configId].every(x=>/^[1-9][0-9]*$/.test(x??""))&&(!rest.length||buildKey&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(buildKey)),"Usage: node core/tools/run-workspace-runtime-config.mjs ORGANIZATION ORG_ID CONFIG_ID [--build-repository REGISTERED_KEY] [--apply]");
 const {actor}=n.verifyOwner(org,orgId),actorId=String(actor.id),target=org+"/aio-workspace-config",boot=n.api("repos/"+target);
 n.verifyPrivateRepo(boot,{organization:org,organizationId:orgId},"aio-workspace-config",{id:configId});n.ownerOnlyRepository(target,actorId);
 const parent=n.branchCommit(target,boot),registry=n.readBoundJson(target,"registry/resources.json",parent.sha);
 check(registry.organization===org&&registry.organizationId===orgId&&registry.systemRepositories.config.id===configId&&registry.systemRepositories.config.nodeId===boot.node_id,"Installation identity mismatch");
 const catalog=n.readBoundJson(target,"core/config/workspace-modules.json",parent.sha);
 const previous=runtimeSettings(n.readBoundJson(target,"custom/runtime-settings.json",parent.sha),catalog);console.log(pretty(previous));
 if(buildKey){
  check(moduleEnabled(previous,"cicd-management",catalog),"CI/CD module disabled; enable it first");
  check(Object.hasOwn(registry.repositories,buildKey),"Build repository must already be registered");const bound=registry.repositories[buildKey],r=n.api("repos/"+org+"/"+bound.name);
  n.verifyPrivateRepo(r,{organization:org,organizationId:orgId},bound.name,bound);check(r.node_id===bound.nodeId,"Build repository identity mismatch");
  check(![registry.systemRepositories.config.id,registry.systemRepositories.assistant.id].includes(String(r.id)),"System repository cannot receive build-runner configuration");
  console.log("Build repository: "+r.full_name+"; "+runnerVariable(previous.cicd));if(!apply)return;
  check(stdin.isTTY&&await ask("Type BUILD "+r.full_name+" to apply CI/CD runner preference: ")==="BUILD "+r.full_name,"Confirmation mismatch");
  if(previous.cicd.mode==="self-hosted")verifyRegisteredRunner(runners(r.full_name),previous.cicd);
  n.verifyOwner(org,orgId,actorId);check(n.branchCommit(target,boot).sha===parent.sha&&!active(r.full_name),"Registry changed or build runs active");
  n.gh(["variable","set","AIO_CICD_RUNNER","--repo",r.full_name,"--body",runnerVariable(previous.cicd)]);
  const v=JSON.parse(n.gh(["variable","list","--repo",r.full_name,"--json","name,value"]));check(v.some(x=>x.name==="AIO_CICD_RUNNER"&&x.value===runnerVariable(previous.cicd)),"Build routing readback failed");console.log("BUILD RUNNER PREFERENCE VERIFIED");return
 }
 if(!apply)return;
 check(stdin.isTTY,"Interactive owner required");
 const modules=await askModules(ask,previous.modules,catalog);
 const automation=await askRunner(ask,"Automation",previous.automation),cicd=modules.includes("cicd-management")?await askRunner(ask,"CI/CD",previous.cicd):null;
 const next=runtimeSettings({securityMode:previous.securityMode,automation,cicd,modules},catalog);
 console.log(pretty(next));
 if(automation.mode==="self-hosted")verifyRegisteredRunner(runners(target),automation);
 check(await ask("Type UPDATE "+org+"/"+orgId+" to change modules and runner settings: ")==="UPDATE "+org+"/"+orgId,"Confirmation mismatch");
 const guard=()=>{n.verifyOwner(org,orgId,actorId);n.ownerOnlyRepository(target,actorId);check(n.branchCommit(target,boot).sha===parent.sha,"Configuration changed");check(!active(target),"Active workflow detected; drain runs before changing routing")};
 guard();
 const publication=inspectPublication(org,orgId,configId,actorId);
 check(publication.parent.sha===parent.sha,"Configuration changed before publication");
 // Pause the consumer projection before changing selection. Failure leaves it paused.
 publishPolicy(publication,{...publication.current,enabled:false});
 const set=(name,value)=>n.gh(["variable","set",name,"--repo",target,"--body",value]);
 set("AIO_RUNTIME_READY","false");guard();
 const commit=n.commitFiles(target,boot,parent,new Map([["custom/runtime-settings.json",pretty(next)]]),"Update organization runner settings");
 check(JSON.stringify(n.readBoundJson(target,"custom/runtime-settings.json",commit))===JSON.stringify(next),"Settings readback failed");
 set("AIO_AUTOMATION_RUNNER",runnerVariable(next.automation));
 set("AIO_CICD_RUNNER",runnerVariable(next.cicd));
 const vars=Object.fromEntries(JSON.parse(n.gh(["variable","list","--repo",target,"--json","name,value"])).map(v=>[v.name,v.value]));
 check(vars.AIO_AUTOMATION_RUNNER===runnerVariable(next.automation)&&vars.AIO_CICD_RUNNER===runnerVariable(next.cicd)&&vars.AIO_RUNTIME_READY==="false","Runner variable readback failed");
 const published=inspectPublication(org,orgId,configId,actorId);
 check(published.parent.sha===commit,"Configuration changed before publication");
 publishPolicy(published,published.next);
 set("AIO_RUNTIME_READY","true");
 check(JSON.parse(n.gh(["variable","list","--repo",target,"--json","name,value"])).some(v=>v.name==="AIO_RUNTIME_READY"&&v.value==="true"),"Readiness readback failed");
 console.log("RUNTIME SETTINGS AND ASSISTANT POLICY VERIFIED. Existing build repositories are not changed or disabled automatically. Apply CI/CD preference separately if enabled; no runner registration or remote host change was performed.");
}
main().catch(e=>{console.error("STOPPED: "+e.message+"; inspect settings and readiness before retrying");process.exitCode=1});
