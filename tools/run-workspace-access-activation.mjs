#!/usr/bin/env node
// Explicit owner activation; separate scoped App, never modifies other Apps.
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import * as n from "./workspace-native.mjs";
import {accessTargets} from "./workspace-access-policy.mjs";
import {accessAppPermissions,createAccessBroker} from "./workspace-access-broker.mjs";
import {verifyInstallationBinding,ownerPilotLock,verifiedVariablePages} from "./workspace-owner-pilot.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const numeric=x=>/^[1-9][0-9]*$/.test(x??"");
async function ask(p){const r=createInterface({input:stdin,output:stdout});try{return (await r.question(p)).trim()}finally{r.close()}}
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use owner GitHub CLI authentication without token/debug overrides");
 const [organization,organizationId,configId,...rest]=process.argv.slice(2);
 check(/^[a-z0-9][a-z0-9-]*-sandbox$/i.test(organization??"")&&numeric(organizationId)&&numeric(configId)&&rest.length<=1&&(!rest.length||rest[0]==="--apply"),"Usage: node core/tools/run-workspace-access-activation.mjs SANDBOX ORG_ID CONFIG_ID [--apply]");
 const {actor}=n.verifyOwner(organization,organizationId),actorId=String(actor.id),target=organization+"/aio-workspace-config",cfg=n.api("repos/"+target);
 n.verifyPrivateRepo(cfg,{organization,organizationId},"aio-workspace-config",{id:configId});n.ownerOnlyRepository(target,actorId);
 const head=n.branchCommit(target,cfg),get=p=>n.readBoundJson(target,p,head.sha),tree=n.treeMap(target,head.tree.sha),registry=get("registry/resources.json"),installed=get("installed-version.json");
 const policyRepo=n.api("repos/"+organization+"/aio-workspace-policy");n.verifyPrivateRepo(policyRepo,{organization,organizationId},"aio-workspace-policy",registry.systemRepositories.policy);
 const ah=n.branchCommit(policyRepo.full_name,policyRepo),av=n.readBoundJson(policyRepo.full_name,"installed-version.json",ah.sha);
 verifyInstallationBinding({organization,organizationId,configId,config:cfg,policy:policyRepo,registry,installed,av});n.policyReadOnlyAudience(policyRepo.full_name,actorId);
 const assets=["workspace-access-policy.mjs","workspace-access-native.mjs","workspace-access-event.mjs","workspace-access-broker.mjs","run-workspace-access-gateway.mjs","run-workspace-access-activation.mjs","workspace-native.mjs","workspace-owner-pilot.mjs","workflow-execution-guard.mjs","workspace-gateway-policy.mjs"];
 for(const asset of assets)check(tree.get("core/tools/"+asset)===n.blobSha(readFileSync(new URL("./"+asset,import.meta.url),"utf8")),"Install the exact reviewed managed access assets first: "+asset);
 check(tree.has(".github/workflows/aio-workspace-access.yml"),"Access workflow is not installed");
 const vars=()=>verifiedVariablePages(JSON.parse(n.gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp","repos/"+target+"/actions/variables?per_page=100"])));
 const secrets=()=>JSON.parse(n.gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp","repos/"+target+"/actions/secrets?per_page=100"])).flatMap(x=>x.secrets);
 const current=vars(),runtime=get("custom/runtime-settings.json");
 check(runtime.securityMode==="standard"&&current.AIO_SECURITY_MODE==="standard"&&current.AIO_RUNTIME_READY==="true","Standard mode with a ready Automation runner is required");
 check(["AIO_PROVISIONING_ENABLED","AIO_WORKSPACE_SYNC_ENABLED","AIO_AUTOMATIC_UPDATES_ENABLED"].every(k=>current[k]!=="true"),"Pause other privileged automation before the access acceptance pilot");
 check(current.AIO_ACCESS_ENABLED!=="true"&&!current.AIO_ACCESS_APP_ID&&!current.AIO_ACCESS_CLIENT_ID&&!secrets().some(s=>s.name==="AIO_ACCESS_PRIVATE_KEY"),"Existing or partial access setup; reconcile instead of overwriting");
 const guard=()=>{
  n.verifyOwner(organization,organizationId,actorId);n.ownerOnlyRepository(target,actorId);n.policyReadOnlyAudience(policyRepo.full_name,actorId);
  check(n.branchCommit(target,cfg).sha===head.sha&&n.branchCommit(policyRepo.full_name,policyRepo).sha===ah.sha,"System revision changed");
  check(!n.api("repos/"+target+"/git/matching-refs/tags/"+ownerPilotLock).some(x=>x.ref==="refs/tags/"+ownerPilotLock),"Existing workspace operation lock");
 };
 guard();
 const targets=accessTargets(registry);
 console.log(JSON.stringify({organization,organizationId,configId,securityMode:"standard",requiredAppPermissions:accessAppPermissions,installation:"selected",repositories:targets.map(r=>({id:r.id,name:r.name})),protectedConfigExcluded:true},null,2));
 if(!rest.length){console.log("ACCESS ACTIVATION PREVIEW ONLY");return}
 check(stdin.isTTY&&await ask("Type ENABLE ACCESS "+organization+"/"+organizationId+" (Enter cancels): ")==="ENABLE ACCESS "+organization+"/"+organizationId,"Confirmation mismatch");
 const appId=await ask("Access App numeric ID: "),clientId=await ask("Access App Client ID: "),pemPath=(await ask("Local private key PEM path (never paste the key): ")).replace(/^"(.*)"$/,"$1");
 check(numeric(appId)&&pemPath,"App identity and local PEM path required");
 const pem=readFileSync(pemPath,"utf8"),broker=await createAccessBroker({clientId,pem,organizationId,appId,targets});
 try{const token=await broker.mint({members:"read",administration:"read"});await broker.revoke(token)}finally{await broker.close()}
 guard();
 const set=(name,value)=>n.gh(["variable","set",name,"--repo",target,"--body",value]);
 set("AIO_ACCESS_ENABLED","false");
 const secret=spawnSync("gh",["secret","set","AIO_ACCESS_PRIVATE_KEY","--repo",target,"--app","actions"],{input:pem,encoding:"utf8",timeout:60000,windowsHide:true});
 check(!secret.error&&secret.status===0&&secrets().some(s=>s.name==="AIO_ACCESS_PRIVATE_KEY"),"Access secret storage not verified");
 set("AIO_ACCESS_APP_ID",appId);set("AIO_ACCESS_CLIENT_ID",clientId);guard();
 const saved=vars();check(saved.AIO_ACCESS_ENABLED==="false"&&saved.AIO_ACCESS_APP_ID===appId&&saved.AIO_ACCESS_CLIENT_ID===clientId&&saved.AIO_RUNTIME_READY==="true"&&saved.AIO_SECURITY_MODE==="standard","Activation variable readback mismatch");
 check(["AIO_PROVISIONING_ENABLED","AIO_WORKSPACE_SYNC_ENABLED","AIO_AUTOMATIC_UPDATES_ENABLED"].every(k=>saved[k]!=="true"),"Other privileged automation became active");
 set("AIO_ACCESS_ENABLED","true");check(vars().AIO_ACCESS_ENABLED==="true","Enable variable readback failed");
 console.log("ACCESS ACTIVATION VERIFIED; exact selected App and secret metadata checked. Live PR/comment acceptance remains separate.");
}
main().catch(e=>{console.error("ACCESS ACTIVATION STOPPED: "+e.message+"; inspect partial settings and do not blindly retry");process.exitCode=1});
