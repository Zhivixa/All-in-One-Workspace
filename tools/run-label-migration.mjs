#!/usr/bin/env node
// Owner-operated, additive-only sandbox migration. No secrets or workflow changes.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import {migrationPlan,applyAdditiveMigration} from "./additive-label-migration.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const same=(a,b)=>typeof a==="string"&&typeof b==="string"&&a.toLowerCase()===b.toLowerCase();
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
function api(path,method="GET",body,paginate=false){
 const args=["api","--hostname","github.com","--method",method,"-H","Accept: application/vnd.github+json","-H","X-GitHub-Api-Version: 2022-11-28"];
 if(paginate)args.push("--paginate","--slurp");
 args.push(path);if(body!==undefined)args.push("--input","-");
 const result=spawnSync("gh",args,{encoding:"utf8",input:body===undefined?undefined:JSON.stringify(body),timeout:30000,maxBuffer:32*1024*1024,windowsHide:true});
 check(!result.error&&result.status===0,"GitHub request failed or timed out; stop and reconcile live inventory before retrying.");
 const data=JSON.parse(result.stdout);
 if(paginate){check(Array.isArray(data)&&data.every(Array.isArray),"Incomplete inventory");return data.flat()}
 return data;
}
async function main(){
 check(Number(process.versions.node.split(".")[0])>=20,"Node 20+ required");
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use the existing authenticated gh session without token/debug overrides");
 const args=process.argv.slice(2),apply=args.at(-1)==="--apply";if(apply)args.pop();
 check(args.length===3,"Usage: node tools/run-label-migration.mjs ORGANIZATION ORG_ID BOOTSTRAP_ID [--apply]");
 const [org,orgId,bootstrapId]=args;
 check(/^[a-z0-9][a-z0-9-]*-sandbox$/i.test(org)&&[orgId,bootstrapId].every(x=>/^[1-9][0-9]*$/.test(x)),"Invalid disposable sandbox identity");
 const target=org+"/company-config";
 const verify=(r,id,name)=>check(String(r.id)===id&&String(r.owner?.id)===orgId&&same(r.owner?.login,org)&&r.name===name&&r.private===true&&r.visibility==="private"&&!r.archived&&!r.fork&&r.permissions?.admin===true,"Repository identity or owner access mismatch");
 const actor=api("user"),member=api("user/memberships/orgs/"+org);
 const owner=()=>{const x=api("user/memberships/orgs/"+org);check(x.state==="active"&&x.role==="admin"&&String(x.organization?.id)===orgId&&same(x.organization?.login,org)&&String(x.user?.id)===String(actor.id),"Authenticated organization owner required")};
 check(String(member.user?.id)===String(actor.id),"Actor identity mismatch");owner();
 const boot=api("repos/"+target);verify(boot,bootstrapId,"company-config");
 const head=()=>api("repos/"+target+"/git/ref/heads/"+encodeURIComponent(boot.default_branch)).object.sha;
 const configCommit=head();
 const get=p=>{const f=api("repos/"+target+"/contents/"+p+"?ref="+configCommit);check(f.type==="file"&&f.encoding==="base64"&&typeof f.sha==="string","Missing config");return {value:JSON.parse(Buffer.from(f.content,"base64").toString("utf8")),sha:f.sha}};
 const state=get("config/deployment/installation-state.json"),registry=state.value;
 const identity={organizationId:orgId,bootstrapId,sourceCommit:registry.sourceCommit,configCommit,registrySha:state.sha,actor:String(actor.id)};
 check(registry.organizationId===orgId&&registry.bootstrapId===bootstrapId&&registry.prefix==="aio-poc-"&&/^[a-f0-9]{40}$/.test(registry.sourceCommit),"Registry mismatch");
 const context={identity,registry,master:get("config/workspace-template.json").value,blueprint:get("config/company-blueprint.json").value,policy:get("config/business-rules.json").value,company:get("examples/company.example.json").value};
 const cache=new Map();
 function readRepo(key){
  const b=registry.repositories[key];check(b&&typeof b.name==="string"&&/^aio-poc-[a-z0-9-]+$/.test(b.name),"Unregistered repository");
  const path="repos/"+org+"/"+b.name,r=api(path);verify(r,b.id,b.name);check(r.node_id===b.nodeId,"Repository node identity changed");
  const labels=api(path+"/labels?per_page=100","GET",undefined,true),issues=api(path+"/issues?state=all&per_page=100","GET",undefined,true);
  return {key,id:String(r.id),nodeId:r.node_id,name:r.name,ownerId:String(r.owner.id),private:r.private,complete:true,labels,issues};
 }
 function read(key){
  owner();check(head()===configCommit,"Bootstrap changed; stop");
  if(!key){verify(api("repos/"+target),bootstrapId,"company-config");for(const k of Object.keys(registry.repositories))cache.set(k,readRepo(k))}
  else{check(cache.has(key),"Uninitialized repository cache");cache.set(key,readRepo(key))}
  check(head()===configCommit,"Bootstrap changed during inventory");
  return migrationPlan({...context,inventory:[...cache.values()]});
 }
 const preview=read(),digest=hash(preview);
 console.log(JSON.stringify({migration:preview.migrationVersion,organization:org,missing:preview.missing,blockers:preview.blockers,repositories:preview.repositories.map(r=>({name:r.name,add:r.add,review:r.review})),digest},null,2));
 if(!apply){console.log("PLAN ONLY: no resources changed.");return}
 check(!preview.blockers.length&&stdin.isTTY,"No blockers and interactive confirmation required");
 const phrase="MIGRATE LABELS "+org+"/"+orgId+" "+digest;
 const rl=createInterface({input:stdin,output:stdout});let answer;try{answer=await rl.question("Type "+phrase+" to authorize additive migration: ")}finally{rl.close()}
 check(answer===phrase,"Confirmation mismatch");
 const result=await applyAdditiveMigration(preview,{read,create:(r,label)=>{
  check(head()===configCommit,"Bootstrap changed immediately before write");
  const receipt=api("repos/"+org+"/"+r.name+"/labels","POST",label);
  console.log("Created label receipt: "+r.name+" / "+label.name+" ("+receipt.id+")");return receipt;
 }});
 console.log(JSON.stringify(result,null,2));
}
main().catch(e=>{console.error("Stopped: "+e.message+" Preserve receipts; refresh preview before retry.");process.exitCode=1});
