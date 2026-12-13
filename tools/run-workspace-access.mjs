#!/usr/bin/env node
import {readFileSync,mkdirSync,writeFileSync,appendFileSync} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import {randomUUID} from "node:crypto";
import * as n from "./workspace-native.mjs";
import {verifyInstallationBinding,ownerPilotLock,releaseOwnerOperationLock} from "./workspace-owner-pilot.mjs";
import {ownerAccessAdapter} from "./workspace-access-native.mjs";
import {parseAccessRequest,planAccess,applyAccess} from "./workspace-access-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use the owner's authenticated GitHub CLI without token/debug overrides");
 const [organization,organizationId,configId,file,...rest]=process.argv.slice(2);
 check(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(organization??"")&&[organizationId,configId].every(x=>/^[1-9][0-9]*$/.test(x??""))&&file&&rest.length<=1&&(!rest.length||rest[0]==="--apply"),"Usage: node core/tools/run-workspace-access.mjs ORGANIZATION ORG_ID CONFIG_ID REQUEST.json [--apply]");
 const apply=rest.length===1;
 check(!apply||/-sandbox$/i.test(organization),"Candidate access mutations are Sandbox-only until live acceptance");
 const bytes=readFileSync(file);check(bytes.length<=8192,"Request too large");const request=parseAccessRequest(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)));
 const {actor}=n.verifyOwner(organization,organizationId),actorId=String(actor.id),target=organization+"/aio-workspace-config",cfg=n.api("repos/"+target);
 n.verifyPrivateRepo(cfg,{organization,organizationId},"aio-workspace-config",{id:configId});n.ownerOnlyRepository(target,actorId);
 const head=n.branchCommit(target,cfg),get=p=>n.readBoundJson(target,p,head.sha),registry=get("registry/resources.json"),installed=get("installed-version.json");
 const assistant=n.api("repos/"+organization+"/aio-workspace-ai-assistant");n.verifyPrivateRepo(assistant,{organization,organizationId},"aio-workspace-ai-assistant",registry.systemRepositories.assistant);
 const ah=n.branchCommit(assistant.full_name,assistant),av=n.readBoundJson(assistant.full_name,"installed-version.json",ah.sha);
 verifyInstallationBinding({organization,organizationId,configId,config:cfg,assistant,registry,installed,av});
 n.assistantReadOnlyAudience(assistant.full_name,actorId);
 const lock="repos/"+target+"/git/ref/tags/"+ownerPilotLock;
 let locked=false;
 const guard=()=>{
  n.verifyOwner(organization,organizationId,actorId);n.ownerOnlyRepository(target,actorId);n.assistantReadOnlyAudience(assistant.full_name,actorId);
  check(n.branchCommit(target,cfg).sha===head.sha&&n.branchCommit(assistant.full_name,assistant).sha===ah.sha,"System revision changed");
  if(locked)check(n.api(lock).object.sha===head.sha,"Access operation lock changed");
  else check(!n.api("repos/"+target+"/git/matching-refs/tags/"+ownerPilotLock).some(x=>x.ref==="refs/tags/"+ownerPilotLock),"Unreconciled workspace operation lock");
 };
 guard();
 const vars=Object.fromEntries(JSON.parse(n.gh(["variable","list","--repo",target,"--json","name,value"])).map(v=>[v.name,v.value]));
 check(!apply||["AIO_ACCESS_ENABLED","AIO_PROVISIONING_ENABLED","AIO_WORKSPACE_SYNC_ENABLED","AIO_AUTOMATIC_UPDATES_ENABLED"].every(k=>vars[k]!=="true"),"Pause privileged automation before the local owner mutation");
 const ctx={registry,actorId,configId,configHead:head.sha},a=ownerAccessAdapter(guard),plan=planAccess(request,ctx,a);
 // Plan stays local; never commit email addresses or membership data to a repository.
 console.log(JSON.stringify(plan,null,2));
 if(!apply||!plan.mutation){console.log("ACCESS PLAN ONLY / NO CHANGE: "+plan.digest);return}
 check(stdin.isTTY,"Interactive owner confirmation required");
 const rl=createInterface({input:stdin,output:stdout});try{check((await rl.question("Type ACCESS "+plan.digest+" to execute this exact reviewed access change (Enter cancels): ")).trim()==="ACCESS "+plan.digest,"Confirmation mismatch")}finally{rl.close()}
 const dir=join(homedir(),"aio-workspace-receipts");mkdirSync(dir,{recursive:true,mode:0o700});
 const journal=join(dir,"access-"+randomUUID()+".jsonl");writeFileSync(journal,JSON.stringify({event:"ACCESS_PLAN",plan})+"\n",{flag:"wx",mode:0o600});
 const record=(event,data)=>appendFileSync(journal,JSON.stringify({event,data})+"\n");
 console.log("Private recovery journal: "+journal);
 guard();const l=n.api("repos/"+target+"/git/refs","POST",{ref:"refs/tags/"+ownerPilotLock,sha:head.sha});check(l.object.sha===head.sha&&l.ref==="refs/tags/"+ownerPilotLock,"Access lock not verified");locked=true;record("LOCK_ACQUIRED",{sha:head.sha});
 const result=applyAccess(request,ctx,{...a,onMutationReturned:()=>record("NATIVE_MUTATION_RETURNED",{operation:request.operation})},plan.digest);record("ACCESS_RESULT",result);console.log("ACCESS NATIVE RESULT "+JSON.stringify(result));
 // Verify protected config remains owner-only and Assistant remains read-only for non-owners.
 guard();releaseOwnerOperationLock(n.api,target,head.sha);record("LOCK_RELEASED",{sha:head.sha});
 console.log("ACCESS "+result.status+" "+JSON.stringify(result));
}
main().catch(e=>{console.error("ACCESS STOPPED: "+e.message+"; inspect native state and any private journal/lock before retrying");process.exitCode=1});
