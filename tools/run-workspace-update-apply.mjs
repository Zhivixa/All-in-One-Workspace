#!/usr/bin/env node
// Owner-controlled coordinated update/rollback. Only signed exact-successor managed assets; no shell relay.
import {readFileSync,writeFileSync,mkdirSync,appendFileSync} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";
import {createHash,randomUUID} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import * as n from "./workspace-native.mjs";
import {verifyReleaseManifest,buildManagedUpdate,verifyProtectedTree} from "./workspace-update-apply.mjs";
import {planSystemUpdate} from "./workspace-update-plan.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},pretty=x=>JSON.stringify(x,null,2)+"\n",SOURCE="Zhivixa/All-in-One-Workspace",SOURCE_ID="1487068031";
async function confirm(phrase){check(stdin.isTTY,"Interactive confirmation required");const rl=createInterface({input:stdin,output:stdout});try{check((await rl.question("Type "+phrase+" to continue: ")).trim()===phrase,"Confirmation mismatch")}finally{rl.close()}}
function textAt(target,path,ref){const f=n.api("repos/"+target+"/contents/"+path+"?ref="+encodeURIComponent(ref));check(f.type==="file"&&f.encoding==="base64","Missing verified file: "+path);const text=Buffer.from(f.content,"base64").toString("utf8");check(n.blobSha(text)===f.sha,"File hash mismatch: "+path);return text}
function loadSystem(org,orgId,id){
 const {actor}=n.verifyOwner(org,orgId),actorId=String(actor.id),target=org+"/aio-workspace-config",config=n.api("repos/"+target);
 n.verifyPrivateRepo(config,{organization:org,organizationId:orgId},"aio-workspace-config",{id});n.ownerOnlyRepository(target,actorId);
 const parent=n.branchCommit(target,config),registry=n.readBoundJson(target,"registry/resources.json",parent.sha);
 check(registry.schemaVersion===2&&registry.organization===org&&registry.organizationId===orgId&&registry.systemRepositories.config.id===id&&registry.systemRepositories.config.nodeId===config.node_id,"Registry identity mismatch");
 const systems={};
 for(const kind of ["config","assistant"]){
  const b=registry.systemRepositories[kind],r=n.api("repos/"+org+"/"+b.name);
  n.verifyPrivateRepo(r,{organization:org,organizationId:orgId},kind==="config"?"aio-workspace-config":"aio-workspace-ai-assistant",b);check(r.node_id===b.nodeId,"System repository drift");(kind==="assistant"?n.assistantReadOnlyAudience:n.ownerOnlyRepository)(r.full_name,actorId);
  const head=n.branchCommit(r.full_name,r),version=n.readBoundJson(r.full_name,"installed-version.json",head.sha);
  check(version.repositoryId===String(r.id)&&version.organizationId===orgId&&version.repositoryKind===kind,"Installed version identity mismatch");
  systems[kind]={repo:r,head,version,tree:n.treeMap(r.full_name,head.tree.sha)};
 }
 return {actorId,systems};
}
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Owner GitHub CLI session required");
 const args=process.argv.slice(2),apply=args.at(-1)==="--apply";if(apply)args.pop();
 check(args.length===5&&["update","rollback"].includes(args[0]),"Usage: node core/tools/run-workspace-update-apply.mjs update|rollback SANDBOX ORG_ID CONFIG_ID MANIFEST_OR_RECEIPT.json [--apply]");
 const [mode,org,orgId,id,path]=args;
 check(/^[a-z0-9][a-z0-9-]*-sandbox$/i.test(org)&&[orgId,id].every(x=>/^[1-9][0-9]*$/.test(x)),"Disposable candidate scope required");
 const {actorId,systems}=loadSystem(org,orgId,id);
 const guard=()=>{n.verifyOwner(org,orgId,actorId);for(const [kind,s] of Object.entries(systems)){(kind==="assistant"?n.assistantReadOnlyAudience:n.ownerOnlyRepository)(s.repo.full_name,actorId);check(n.branchCommit(s.repo.full_name,s.repo).sha===s.head.sha,"System repository changed; stop")}};
 if(mode==="rollback"){
  const receipt=JSON.parse(readFileSync(path,"utf8"));
  check(receipt.schemaVersion===1&&receipt.organizationId===orgId&&receipt.configId===id&&["VERIFIED","IN_PROGRESS"].includes(receipt.status)&&receipt.systems,"Verified exact update receipt required");
  // Rollback is a forward commit restoring only recorded managed files, not a reset or force-push.
  const work={};
  for(const k of ["config","assistant"]){
   const s=systems[k],b=receipt.systems[k];
   check(b.repositoryId===String(s.repo.id)&&/^[a-f0-9]{40}$/.test(b.before),"Rollback receipt identity mismatch");
   if(!b.after){check(s.head.sha===b.before,"Ambiguous unrecorded commit; reconcile manually");continue}
   check(s.head.sha===b.after,"Rollback refused: head changed");
   const prior=n.api("repos/"+s.repo.full_name+"/git/commits/"+b.before),before=n.treeMap(s.repo.full_name,prior.tree.sha);
   const paths=new Set([...before.keys(),...s.tree.keys()].filter(p=>before.get(p)!==s.tree.get(p)));
   check(paths.size>0&&[...paths].every(p=>p==="installed-version.json"||p.startsWith("core/")),"Rollback would touch protected data");
   work[k]=new Map([...paths].map(p=>[p,before.has(p)?textAt(s.repo.full_name,p,b.before):null]));
  }
  console.log("ROLLBACK PREVIEW: "+JSON.stringify(Object.fromEntries(Object.entries(work).map(([k,v])=>[k,[...v.keys()]]))));
  if(!apply)return;await confirm("ROLLBACK "+org+"/"+orgId);guard();
  for(const k of ["assistant","config"]){if(!work[k])continue;const s=systems[k];const c=n.commitFiles(s.repo.full_name,s.repo,s.head,work[k],"Restore previously verified managed release");console.log("ROLLBACK VERIFIED "+k+" "+c)}
  return;
 }
 const local=systems.config,other=systems.assistant;
 check(local.version.version===other.version.version&&local.version.sourceCommit===other.version.sourceCommit,"System versions diverge; reconcile before update");
 const envelope=JSON.parse(readFileSync(path,"utf8"));check(typeof envelope.manifestBase64==="string"&&typeof envelope.signature==="string","Signed release envelope required");
 const trusted=textAt(local.repo.full_name,"custom/update-signing-public.pem",local.head.sha);
 const release=verifyReleaseManifest(Buffer.from(envelope.manifestBase64,"base64"),envelope.signature,trusted);
 const upstream=n.api("repos/"+SOURCE);check(String(upstream.id)===SOURCE_ID&&upstream.full_name===SOURCE&&!upstream.private,"Publisher identity mismatch");
 const immutable=n.api("repos/"+SOURCE+"/git/commits/"+release.sourceCommit);check(immutable.sha===release.sourceCommit,"Signed source revision unavailable");
 const policy=n.readBoundJson(local.repo.full_name,"update-policy.json",local.head.sha);
 const decision=planSystemUpdate(local.version,release,policy);check(["AUTOMATIC_CANDIDATE","APPROVAL_REQUIRED","MANUAL_UPDATE"].includes(decision.decision),"Release not applicable");
 const plans={};
 for(const k of ["config","assistant"]){
  const assets=release.assets[k];check(Array.isArray(assets)&&assets.length<=200,"Invalid signed assets");
  const contents=new Map(assets.map(f=>{check(typeof f.sourcePath==="string"&&/^(config|tools|starter|plugins|docs)\/[a-zA-Z0-9_.\/-]+$/.test(f.sourcePath)&&!f.sourcePath.split("/").some(x=>!x||x==="."||x===".."),"Invalid signed source path");return [f.sourcePath,textAt(SOURCE,f.sourcePath,release.sourceCommit)]}));
  plans[k]=buildManagedUpdate(k,systems[k].version,release,systems[k].tree,contents);
 }
 const preview={organizationId:orgId,configId:id,decision:decision.decision,version:release.version,sourceCommit:release.sourceCommit,plans:Object.fromEntries(Object.entries(plans).map(([k,p])=>[k,p.changes.map(({content,...x})=>x)]))};
 const digest=createHash("sha256").update(pretty(preview)).digest("hex");console.log(pretty(preview));if(!apply)return;
 await confirm("UPDATE "+digest);guard();
 const dir=join(homedir(),"aio-workspace-receipts");mkdirSync(dir,{recursive:true,mode:0o700});const journal=join(dir,"update-"+randomUUID()+".json");
 const receipt={schemaVersion:1,organizationId:orgId,configId:id,status:"IN_PROGRESS",systems:{config:{repositoryId:String(local.repo.id),before:local.head.sha},assistant:{repositoryId:String(other.repo.id),before:other.head.sha}}};
 writeFileSync(journal,pretty(receipt),{flag:"wx",mode:0o600});console.log("Recovery receipt: "+journal);
 for(const k of ["assistant","config"]){
  const s=systems[k],p=plans[k];n.verifyOwner(org,orgId,actorId);(k==="assistant"?n.assistantReadOnlyAudience:n.ownerOnlyRepository)(s.repo.full_name,actorId);
  const changes=new Map(p.changes.map(x=>[x.path,x.content]));changes.set("installed-version.json",pretty({...s.version,version:release.version,sourceCommit:release.sourceCommit}));
  const commit=n.commitFiles(s.repo.full_name,s.repo,s.head,changes,"Install signed AIO managed release "+release.version);
  const after=n.treeMap(s.repo.full_name,n.branchCommit(s.repo.full_name,s.repo).tree.sha);verifyProtectedTree(s.tree,after,p.changes);receipt.systems[k].after=commit;writeFileSync(journal,pretty(receipt));
 }
 receipt.status="VERIFIED";writeFileSync(journal,pretty(receipt));console.log("UPDATE VERIFIED; receipt: "+journal);
}
main().catch(e=>{console.error("STOPPED: "+e.message+"; inspect receipt and repository heads before recovery");process.exitCode=1});
