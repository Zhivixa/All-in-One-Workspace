#!/usr/bin/env node
// Fixed owner-authorized access operations from immutable PR data on the trusted branch.
import {readFileSync,appendFileSync,writeFileSync} from "node:fs";
import * as n from "./workspace-native.mjs";
import {ownerAccessAdapter} from "./workspace-access-native.mjs";
import {accessTargets,planAccess,applyAccess} from "./workspace-access-policy.mjs";
import {accessEventBinding,accessRequestFromBlob} from "./workspace-access-event.mjs";
import {createAccessBroker} from "./workspace-access-broker.mjs";
import {verifyOwnerMembership} from "./workspace-gateway-policy.mjs";
import {workflowExecutionGuard,requireWorkflowWrite} from "./workflow-execution-guard.mjs";
import {ownerPilotLock,releaseOwnerOperationLock} from "./workspace-owner-pilot.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},same=(a,b)=>typeof a==="string"&&typeof b==="string"&&a.toLowerCase()===b.toLowerCase();
const using=(token,fn)=>{const old=process.env.GH_TOKEN;process.env.GH_TOKEN=token;try{return fn()}finally{if(old===undefined)delete process.env.GH_TOKEN;else process.env.GH_TOKEN=old}};
const read=p=>JSON.parse(readFileSync(p,"utf8"));
async function main(){
 const mode=process.argv[2],trusted=process.env.GH_TOKEN,pem=process.env.AIO_ACCESS_PRIVATE_KEY,clientId=process.env.AIO_ACCESS_CLIENT_ID,appId=process.env.AIO_ACCESS_APP_ID;
 delete process.env.AIO_ACCESS_PRIVATE_KEY;delete process.env.AIO_ACCESS_CLIENT_ID;
 check(["preview","apply"].includes(mode)&&process.argv.length===3&&trusted&&process.env.GITHUB_EVENT_NAME==="issue_comment"&&process.env.AIO_ACCESS_ENABLED==="true"&&process.env.AIO_SECURITY_MODE==="standard"&&process.env.AIO_RUNTIME_READY==="true","Access gateway disabled or unsupported security/runtime mode");
 check(["AIO_PROVISIONING_ENABLED","AIO_WORKSPACE_SYNC_ENABLED","AIO_AUTOMATIC_UPDATES_ENABLED"].every(k=>process.env[k]!=="true"),"Other privileged automation must be paused during access acceptance");
 const start=await workflowExecutionGuard();check(start.allowed,start.reason);process.env.AIO_EXECUTION_DEADLINE=String(start.deadline);
 const target=process.env.GITHUB_REPOSITORY,event=read(process.env.GITHUB_EVENT_PATH);
 check(/^[a-z0-9][a-z0-9-]*-sandbox\/aio-workspace-config$/i.test(target??""),"Sandbox configuration repository required");
 const registry=read("registry/resources.json"),policy=read("registry/request-policy.json"),installed=read("installed-version.json"),runtime=read("custom/runtime-settings.json");
 check(runtime.securityMode==="standard"&&installed.organizationId===registry.organizationId&&installed.repositoryId===registry.systemRepositories.config.id,"Installed configuration receipt mismatch");
 const get=p=>using(trusted,()=>n.api(p)),org=registry.organization,actorId=String(event.sender?.id);
 const inspect=()=>{
  const repository=get("repos/"+target),base=get("repos/"+target+"/git/ref/heads/"+encodeURIComponent(repository.default_branch)).object.sha;
  check(base===process.env.GITHUB_SHA&&process.env.GITHUB_REF==="refs/heads/"+repository.default_branch&&String(repository.id)===process.env.GITHUB_REPOSITORY_ID&&actorId===process.env.GITHUB_ACTOR_ID,"Trusted run identity or branch changed");
  const pr=get("repos/"+target+"/pulls/"+event.issue.number),files=get("repos/"+target+"/pulls/"+event.issue.number+"/files?per_page=2"),comment=get("repos/"+target+"/issues/comments/"+event.comment.id),permission=get("repos/"+target+"/collaborators/"+encodeURIComponent(event.sender.login)+"/permission");
  const b=accessEventBinding({event,repository,registry,policy,pr,files,comment,permission,base,actorId,mode});
  using(trusted,()=>n.ownerOnlyRepository(target,actorId));
  return {b,request:accessRequestFromBlob(get("repos/"+target+"/contents/"+b.path+"?ref="+b.headSha),b),repository};
 };
 const initial=inspect(),b=initial.b,targets=accessTargets(registry);
 const broker=await createAccessBroker({clientId,pem,organizationId:registry.organizationId,appId,targets});
 try{
  const readToken=await broker.mint({members:"read",administration:"read"});
  const actorGuard=()=>{
   const m=using(readToken,()=>n.api("orgs/"+org+"/memberships/"+encodeURIComponent(b.actorLogin)));
   verifyOwnerMembership(m,actorId,registry.organizationId);
   const o=using(readToken,()=>n.api("orgs/"+org));check(String(o.id)===registry.organizationId&&same(o.login,org)&&o.default_repository_permission==="none","Organization access policy changed");
  };
  const policyRepo=registry.systemRepositories.policy,policyName=org+"/"+policyRepo.name;
  // The Access App intentionally has no Contents permission. The matching policy
  // receipt cannot be read with this token; do not request broad Contents privileges.
  // Verify its exact identity/audience using metadata and administration read instead.
  const aiGuard=()=>using(readToken,()=>{
   const r=n.api("repos/"+policyName);check(String(r.id)===policyRepo.id&&r.node_id===policyRepo.nodeId&&String(r.owner?.id)===registry.organizationId&&r.private===true&&r.visibility==="private"&&!r.archived&&!r.fork,"policy identity mismatch");
   n.policyReadOnlyAudience(policyName,actorId);
  });
  actorGuard();aiGuard();
  const binding={prNumber:b.prNumber,headSha:b.headSha,blobSha:b.blobSha,baseSha:b.baseSha,actorId:b.actorId};
  const ctx={registry,actorId,configId:b.configId,configHead:b.baseSha,remote:true,requestBinding:binding};
  const readAdapter=Object.fromEntries(Object.entries(ownerAccessAdapter()).filter(([k])=>["get","list","optional","teamRepository"].includes(k)).map(([k,fn])=>[k,(...args)=>using(readToken,()=>fn(...args))]));
  const plan=planAccess(initial.request,ctx,readAdapter);
  if(mode==="preview"){console.log(JSON.stringify({status:"ACCESS_PREVIEW_VERIFIED",plan},null,2));return}
  check(plan.digest===b.approvedDigest,"Access approval digest no longer matches live plan");
  if(!plan.mutation){console.log("ACCESS NO_CHANGE "+plan.digest);return}
  const lockRef="refs/tags/"+ownerPilotLock,lockPath="repos/"+target+"/git/ref/tags/"+ownerPilotLock,attempt="refs/tags/aio-access-attempt-"+plan.digest;
  let locked=false;
  const guard=()=>{
   check(Date.now()<Number(process.env.AIO_EXECUTION_DEADLINE),"Access execution expired");actorGuard();aiGuard();
   const x=inspect();check(x.b.headSha===b.headSha&&x.b.blobSha===b.blobSha&&x.b.approvedDigest===b.approvedDigest,"Request or approval changed");
   if(locked)check(get(lockPath).object.sha===b.baseSha,"Access lock changed");
   else check(!get("repos/"+target+"/git/matching-refs/tags/"+ownerPilotLock).some(x=>x.ref===lockRef),"Existing operation lock; reconcile first");
  };
  await requireWorkflowWrite();guard();
  const repository=plan.before.repository,scope=repository?[targets.find(r=>r.id===repository.id)]:targets;
  const token=await broker.mint(repository?{members:"read",administration:"write"}:{members:"write",administration:"read"},scope);
  const baseAdapter=ownerAccessAdapter(),a={...readAdapter,guard,mutate:(path,method,body)=>{
   check(path===plan.mutation.path&&method===plan.mutation.method&&JSON.stringify(body)===JSON.stringify(plan.mutation.body),"Unplanned access write");
   return using(token,()=>baseAdapter.mutate(path,method,body));
  }};
  writeFileSync("aio-access-receipt.jsonl",JSON.stringify({event:"ACCESS_PLAN",digest:plan.digest,binding,operation:initial.request.operation})+"\n",{flag:"wx"});
  const record=(event,data)=>appendFileSync("aio-access-receipt.jsonl",JSON.stringify({event,data})+"\n");
  guard();await requireWorkflowWrite();
  using(trusted,()=>n.api("repos/"+target+"/git/refs","POST",{ref:attempt,sha:b.baseSha}));record("ATTEMPT_RESERVED",{attempt});
  const l=using(trusted,()=>n.api("repos/"+target+"/git/refs","POST",{ref:lockRef,sha:b.baseSha}));check(l.ref===lockRef&&l.object.sha===b.baseSha,"Access lock receipt mismatch");locked=true;record("LOCK_ACQUIRED",{sha:b.baseSha});
  const result=applyAccess(initial.request,ctx,{...a,onMutationReturned:()=>record("NATIVE_MUTATION_RETURNED",{operation:initial.request.operation})},plan.digest);record("ACCESS_RESULT",result);console.log("ACCESS NATIVE RESULT "+JSON.stringify(result));
  guard();using(trusted,()=>releaseOwnerOperationLock(n.api,target,b.baseSha));record("LOCK_RELEASED",{sha:b.baseSha});console.log("ACCESS "+result.status+" "+JSON.stringify(result));
 }finally{await broker.close()}
}
main().catch(e=>{console.error("ACCESS GATEWAY STOPPED: "+String(e.message).replace(/[\r\n]/g," ")+"; inspect immutable request, attempt and lock before recovery");process.exitCode=1});
