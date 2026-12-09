#!/usr/bin/env node
// Explicit administrator operation, never an unattended privileged workflow.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import {auditPath,legacySource,auditUpgradePlan,executeAuditUpgrade} from "./audit-upgrade.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const same=(a,b)=>typeof a==="string"&&typeof b==="string"&&a.toLowerCase()===b.toLowerCase();
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
function api(path,method="GET",body,paginate=false){
 const args=["api","--hostname","github.com","--method",method,"-H","Accept: application/vnd.github+json","-H","X-GitHub-Api-Version: 2022-11-28"];
 if(paginate)args.push("--paginate","--slurp");
 args.push(path);if(body!==undefined)args.push("--input","-");
 const r=spawnSync("gh",args,{encoding:"utf8",input:body===undefined?undefined:JSON.stringify(body),timeout:30000,maxBuffer:32*1024*1024,windowsHide:true});
 check(!r.error&&r.status===0,"GitHub request failed or timed out; stop, inspect live state before retry");
 const data=JSON.parse(r.stdout);if(!paginate)return data;
 check(Array.isArray(data)&&data.every(Array.isArray),"Incomplete inventory");return data.flat();
}
const file=(target,path,ref)=>{const f=api("repos/"+target+"/contents/"+path+"?ref="+encodeURIComponent(ref));check(f.type==="file"&&f.encoding==="base64"&&typeof f.sha==="string","Missing file");return {sha:f.sha,content:Buffer.from(f.content,"base64").toString("utf8")}};
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use existing authenticated gh session without token overrides");
 check(Number(process.versions.node.split(".")[0])>=20,"Node 20+ required");
 const args=process.argv.slice(2),apply=args.includes("--apply"),restore=args.includes("--restore-legacy");
 const rest=args.filter(x=>!["--apply","--restore-legacy"].includes(x));
 check(rest.length===3&&args.length===3+Number(apply)+Number(restore),"Usage: node tools/run-audit-upgrade.mjs ORGANIZATION ORG_ID BOOTSTRAP_ID [--restore-legacy] [--apply]");
 const [org,orgId,bootstrapId]=rest;
 check(/^[a-z0-9][a-z0-9-]*-sandbox$/i.test(org)&&[orgId,bootstrapId].every(x=>/^[1-9][0-9]*$/.test(x)),"Disposable sandbox required");
 const target=org+"/company-config",actor=api("user");
 const owner=()=>{const m=api("user/memberships/orgs/"+org);check(m.state==="active"&&m.role==="admin"&&String(m.organization?.id)===orgId&&same(m.organization?.login,org)&&String(m.user?.id)===String(actor.id),"Authenticated owner required")};
 const verify=(r,id,name)=>check(String(r.id)===id&&String(r.owner?.id)===orgId&&same(r.owner?.login,org)&&r.name===name&&r.private===true&&r.visibility==="private"&&!r.archived&&!r.fork&&r.permissions?.admin===true,"Repository identity or permission mismatch");
 const head=(dest,branch)=>api("repos/"+dest+"/git/ref/heads/"+encodeURIComponent(branch)).object.sha;
 owner();const boot=api("repos/"+target);verify(boot,bootstrapId,"company-config");const configCommit=head(target,boot.default_branch);
 const cfg=path=>file(target,path,configCommit),state=cfg("config/deployment/installation-state.json"),registry=JSON.parse(state.content);
 check(registry.sourceCommit===legacySource&&registry.organizationId===orgId&&registry.bootstrapId===bootstrapId&&registry.prefix==="aio-poc-","Original registered sandbox installation required");
 const original="Zhivixa/All-in-One-Workspace";
 const originalConfig=path=>{const local=cfg(path),pinned=file(original,path,legacySource);check(local.sha===pinned.sha&&local.content===pinned.content,"Installed source definition drift: "+path);return JSON.parse(local.content)};
 const identity={organizationId:orgId,bootstrapId,sourceCommit:registry.sourceCommit,configCommit,registrySha:state.sha,actor:String(actor.id)};
 const context={identity,registry,master:originalConfig("config/workspace-template.json"),blueprint:originalConfig("config/company-blueprint.json"),policy:originalConfig("config/business-rules.json"),company:originalConfig("examples/company.example.json")};
 const active=dest=>["queued","in_progress","waiting","requested","pending"].some(status=>api("repos/"+dest+"/actions/runs?status="+status+"&per_page=1").total_count>0);
 const repos=Object.entries(registry.repositories);
 const cache=new Map();
 function read(keyOnly){
  owner();check(head(target,boot.default_branch)===configCommit,"Bootstrap changed");
  for(const [key,b] of repos){
   if(keyOnly&&key!==keyOnly)continue;
   check(/^aio-poc-[a-z0-9-]+$/.test(b.name),"Unregistered repository");const dest=org+"/"+b.name,r=api("repos/"+dest);verify(r,b.id,b.name);check(r.node_id===b.nodeId,"Repository node identity mismatch");
   const h=head(dest,r.default_branch),f=file(dest,auditPath,h);
   const inventory={key,id:String(r.id),nodeId:r.node_id,name:r.name,ownerId:String(r.owner.id),private:r.private,complete:true,labels:api("repos/"+dest+"/labels?per_page=100","GET",undefined,true),issues:api("repos/"+dest+"/issues?state=all&per_page=100","GET",undefined,true)};
   const running=active(dest);check(head(dest,r.default_branch)===h,"Repository changed during preview");
   cache.set(key,{inventory,audit:{key,id:b.id,head:h,sha:f.sha,content:f.content,active:running}});
  }
  check(head(target,boot.default_branch)===configCommit,"Bootstrap changed during preview");
  return auditUpgradePlan({...context,inventory:[...cache.values()].map(x=>x.inventory)},[...cache.values()].map(x=>x.audit),restore);
 }
 const preview=read(),digest=hash(preview);
 const {inventory:privateInventory,...summary}=preview;
 console.log(JSON.stringify({...summary,repositories:preview.repositories.map(({desired,...r})=>r),digest},null,2));
 if(!apply){console.log("PLAN ONLY: no resources changed.");return}
 check(stdin.isTTY&&!preview.repositories.some(r=>r.decision==="BLOCK_UNKNOWN_CONTENT"),"Interactive review required; unknown workflow content blocks apply");
 const phrase=(restore?"RESTORE AUDITS ":"UPGRADE AUDITS ")+org+"/"+orgId+" "+digest;
 const rl=createInterface({input:stdin,output:stdout});let answer;try{answer=await rl.question("Type "+phrase+" to authorize only eligible audit replacements: ")}finally{rl.close()}
 check(answer===phrase,"Confirmation mismatch");
 const result=await executeAuditUpgrade(preview,{read,replace:r=>{
  owner();check(head(target,boot.default_branch)===configCommit,"Bootstrap changed");
  const dest=org+"/"+r.name,live=api("repos/"+dest);verify(live,r.id,r.name);
  check(head(dest,live.default_branch)===r.head&&file(dest,auditPath,r.head).sha===r.sha&&!active(dest),"Audit or Actions status changed");
  const receipt=api("repos/"+dest+"/contents/"+auditPath,"PUT",{message:restore?"Restore exact legacy AIO audit":"Upgrade AIO audit to canonical policy v1",content:Buffer.from(r.desired,"utf8").toString("base64"),sha:r.sha,branch:live.default_branch});
  check(receipt.commit?.sha&&receipt.content?.sha,"Missing receipt");
  console.log("Audit write receipt: "+r.name+" / "+receipt.commit.sha);
  const commit=api("repos/"+dest+"/commits/"+receipt.commit.sha);
  check(commit.parents?.length===1&&commit.parents[0].sha===r.head&&commit.files?.length===1&&commit.files[0].filename===auditPath,"Unexpected commit parent or file changes");
  check(head(dest,live.default_branch)===receipt.commit.sha&&file(dest,auditPath,receipt.commit.sha).content===r.desired,"Audit readback mismatch");
  return {head:receipt.commit.sha,sha:receipt.content.sha};
 }});
 console.log(JSON.stringify(result,null,2));
}
main().catch(e=>{console.error("Stopped: "+e.message+" Preserve receipts; refresh preview.");process.exitCode=1});
