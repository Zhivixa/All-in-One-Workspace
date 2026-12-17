#!/usr/bin/env node
// Install private system core, then optionally provision explicitly selected business resources through the owner CLI.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import {pathToFileURL} from "node:url";
import {mkdtempSync,mkdirSync,writeFileSync,appendFileSync,rmSync} from "node:fs";
import {tmpdir,homedir} from "node:os";
import {join,dirname} from "node:path";
const SOURCE="Zhivixa/All-in-One-Workspace",SOURCE_ID="1487068031";
const PIN="ffed61d6cf4f479416d64319f096a57652b79405";
const NAMES={config:"aio-workspace-config"};
const check=(v,m)=>{if(!v)throw Error(m)};
const id=x=>/^[1-9][0-9]*$/.test(String(x??""));
const same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
const json=x=>JSON.stringify(x,null,2)+"\n";
const sha=s=>{const b=Buffer.from(s);return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")};
export function parseConfigurationArgs(args){
 const o={apply:false,reset:false,resumeDocumentCenter:false},seen=new Set();
 for(let i=0;i<args.length;i++){
  const a=args[i];check(!seen.has(a),"Duplicate argument: "+a);seen.add(a);
  if(a==="--apply")o.apply=true;
  else if(a==="--reset")o.reset=true;
  else if(a==="--resume-document-center")o.resumeDocumentCenter=true;
  else if(a==="--organization"||a==="--organization-id"){check(i+1<args.length,"Missing argument value");o[a==="--organization"?"organization":"organizationId"]=args[++i]}
  else throw Error("Unsupported configuration-only option: "+a+". Use the documented installer options.");
 }
 check(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(o.organization??"")&&id(o.organizationId),"Organization and exact ID required");
 check(!(o.reset&&o.resumeDocumentCenter),"Choose reset or resume document center, not both");
 return o;
}
export function systemInventoryPlan(repos){
 check(Array.isArray(repos),"Incomplete inventory");
 check(!repos.some(r=>same("company-config",r.name)||/^aio-workspace-/i.test(r.name)),"Existing legacy or system repository found. No adoption, duplicate install, automatic rename or overwrite; use a reviewed migration/recovery.");
 return Object.entries(NAMES).map(([key,name])=>({key,name,private:true,auto_init:true,has_issues:false,has_wiki:false}));
}
export function retryableRead(args,detail){
 const method=args.includes("--method")?args[args.indexOf("--method")+1]:"GET";
 return args[0]==="api"&&method==="GET"&&!args.includes("--input")&&/timeout|timed out|ETIMEDOUT|ECONNRESET|connectex|connection reset|connection refused|temporar(?:y|ily)|TLS handshake|unexpected EOF|HTTP (?:429|500|502|503|504)\b/i.test(detail);
}
function ghFailure(args,r){
 const method=args.includes("--method")?args[args.indexOf("--method")+1]:"GET";
 const endpoint=args[args.indexOf("--input")>=0?args.indexOf("--input")-1:args.length-1];
 const detail=[r.error?.message,r.stderr?.trim()].filter(Boolean).join(" | ").replace(/(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]+/g,"[redacted]").slice(0,1200);
 return {label:args[0]==="api"?method+" "+endpoint:args[0],detail};
}
function gh(args,input){
 for(let attempt=1;attempt<=3;attempt++){
  const r=spawnSync("gh",args,{encoding:"utf8",input:input===undefined?undefined:JSON.stringify(input),maxBuffer:32*1024*1024,timeout:90000,windowsHide:true});
  if(!r.error&&r.status===0)return r.stdout?.trim()??"";
  const {label,detail}=ghFailure(args,r);
  if(attempt<3&&retryableRead(args,detail)){
   console.warn("Temporary GitHub read failure ("+label+"); retry "+attempt+"/2.");
   Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,attempt*1000);continue;
  }
  throw Error("GitHub CLI failed ("+label+"): "+(detail||"exit "+r.status)+". Stop and reconcile before retrying.");
 }
}
function api(p,method="GET",body){
 const args=["api","--hostname","github.com","--method",method,"-H","Accept: application/vnd.github+json","-H","X-GitHub-Api-Version: 2022-11-28",p];
 if(body!==undefined)args.push("--input","-");
 const r=gh(args,body);return r?JSON.parse(r):null;
}
function inventory(org){
 const r=JSON.parse(gh(["api","--hostname","github.com","--paginate","--slurp","orgs/"+org+"/repos?type=all&per_page=100"]));
 check(Array.isArray(r)&&r.every(Array.isArray),"Incomplete repository inventory");return r.flat();
}
function owner(o){
 const a=api("user"),m=api("user/memberships/orgs/"+o.organization),org=api("orgs/"+o.organization);
 check(m.state==="active"&&m.role==="admin"&&String(m.user?.id)===String(a.id)&&String(m.organization?.id)===o.organizationId&&String(org.id)===o.organizationId&&same(org.login,o.organization)&&!same(org.login,"Zhivixa")&&o.organizationId!=="362847975","Exact authorized organization owner required; publisher prohibited");
 check(org.default_repository_permission==="none","Organization base repository permission must already be None. Review in GitHub organization settings; installer will not change existing access.");
 return a;
}
function verifiedRepo(o,name,expected){
 const r=api("repos/"+o.organization+"/"+name);
 check(String(r.owner?.id)===o.organizationId&&same(r.owner?.login,o.organization)&&r.name===name&&r.private===true&&r.visibility==="private"&&!r.archived&&!r.fork&&r.permissions?.admin===true&&id(r.id)&&String(r.id)===String(expected),"Repository identity/visibility mismatch: "+name);
 return r;
}
function ref(r){return api("repos/"+r.full_name+"/git/ref/heads/"+encodeURIComponent(r.default_branch)).object.sha}
function tree(r,commit){const c=api("repos/"+r.full_name+"/git/commits/"+commit),t=api("repos/"+r.full_name+"/git/trees/"+c.tree.sha+"?recursive=1");check(!t.truncated,"Incomplete repository tree");return {sha:c.tree.sha,entries:new Map(t.tree.filter(x=>x.type!=="tree").map(x=>[x.path,x.sha]))}}
function install(r,files){
 const parent=ref(r),old=tree(r,parent);
 check([...old.entries.keys()].every(p=>p==="README.md"),"New repository changed before installation; stop without overwriting");
 const entries=[...files].map(([path,content])=>({path,mode:"100644",type:"blob",content}));
 const t=api("repos/"+r.full_name+"/git/trees","POST",{base_tree:old.sha,tree:entries});
 const c=api("repos/"+r.full_name+"/git/commits","POST",{message:"Install configuration-only All-in-One Workspace",tree:t.sha,parents:[parent]});
 check(ref(r)===parent,"Concurrent repository change; stop");
 api("repos/"+r.full_name+"/git/refs/heads/"+encodeURIComponent(r.default_branch),"PATCH",{sha:c.sha,force:false});
 check(ref(r)===c.sha,"Commit readback mismatch");const end=tree(r,c.sha);
 check([...files].every(([p,s])=>end.entries.get(p)===sha(s)),"Installed asset hash mismatch");
 return c.sha;
}
export function bundlePath(path){
 if(path==="policy/repository-manifest.json"||path==="policy/operating-contract.md")return ["config","core/references/"+path.slice("policy/".length)];
 if(path==="config/workspace-modules.json"||path==="tools/workspace-runtime-settings.mjs"||path==="tools/workspace-policy.mjs")return ["config","core/"+path];
 if(["tools/run-system-update-check.mjs","tools/run-system-update-automatic.mjs","tools/workspace-release-reader.mjs","tools/workspace-update-plan.mjs","tools/workspace-update-apply.mjs","tools/workflow-execution-guard.mjs","tools/run-workflow-execution-guard.mjs"].includes(path))return ["config","core/"+path];
 if(path==="starter/system/aio-system-update-check.yml")return ["config",".github/workflows/aio-system-update-check.yml"];
 if(["tools/workspace-business-setup.mjs","tools/workspace-document-policy.mjs","tools/run-workspace-document-center.mjs","tools/run-workspace-document-index.mjs","docs/business-first-setup.md"].includes(path))return ["config","core/"+path];
 if(path==="starter/system/aio-workspace-sync.yml")return ["config",".github/workflows/aio-workspace-sync.yml"];
 if(path==="starter/system/aio-workspace-request-preview.yml")return ["config",".github/workflows/aio-workspace-request-preview.yml"];
 if(path==="starter/system/aio-workspace-access.yml")return ["config",".github/workflows/aio-workspace-access.yml"];
 if(["tools/workspace-access-event.mjs","tools/workspace-access-broker.mjs","tools/run-workspace-access-gateway.mjs","tools/run-workspace-access-activation.mjs","tools/workspace-access-policy.mjs","tools/workspace-access-native.mjs","tools/run-workspace-access.mjs","docs/access-administration.md"].includes(path))return ["config","core/"+path];
 if(path==="starter/system/aio-workspace-provisioning.yml")return ["config",".github/workflows/aio-workspace-provisioning.yml"];
 if(/^config\/[^/]+\.json$/.test(path)||/^starter\/(issue-forms|repository-roles)\//.test(path)||["starter/checklists.md","docs/adr-002-configuration-only-installation.md","docs/generation-2-operations.md","docs/provisioning-gateway.md","tools/issue-policy.mjs","tools/canonical-policy.mjs","tools/workspace-provisioning-plan.mjs","tools/workspace-provisioning-executor.mjs","tools/workspace-request-intake.mjs","tools/run-workspace-request-preview.mjs","tools/workspace-gateway-policy.mjs","tools/workspace-gateway-broker.mjs","tools/workspace-gateway-event.mjs","tools/run-workspace-gateway.mjs","tools/run-workspace-gateway-activation.mjs","tools/workspace-runtime-settings.mjs","tools/run-workspace-runtime-config.mjs","docs/independent-policy.md","starter/ci/dotnet-ci.yml","docs/runtime-configuration.md","docs/quick-start.md","docs/administrator-installation.md","docs/user-guideline.md","docs/installer-release-candidate.md","tools/workspace-native.mjs","tools/run-workspace-provisioning.mjs","tools/workspace-owner-pilot.mjs","tools/run-workspace-acceptance.mjs","docs/production-acceptance.md","tools/workspace-sync-policy.mjs","tools/run-workspace-sync-scope.mjs","tools/run-workspace-sync.mjs","tools/project-projection-executor.mjs","tools/github-app-manifest.mjs","tools/workspace-app-scope.mjs","tools/run-workspace-app-activation.mjs","tools/run-workspace-update-apply.mjs"].includes(path))return ["config","core/"+path];
 return null;
}
export const documentRecoveryTools=["run-workspace-document-center.mjs","workspace-native.mjs","workspace-owner-pilot.mjs","workspace-document-policy.mjs","workspace-business-setup.mjs"];
function bundles(onlyPaths=null){
 const source=api("repos/"+SOURCE);check(String(source.id)===SOURCE_ID&&source.full_name===SOURCE&&!source.private,"Publisher identity mismatch");
 const c=api("repos/"+SOURCE+"/git/commits/"+PIN);check(c.sha===PIN,"Source pin mismatch");
 const t=api("repos/"+SOURCE+"/git/trees/"+c.tree.sha+"?recursive=1");check(!t.truncated,"Incomplete publisher tree");
 const result={config:new Map()};
 for(const e of t.tree){
  if(e.type==="tree")continue;const dest=bundlePath(e.path);if(!dest||onlyPaths&&!onlyPaths.includes(dest[1]))continue;
  check(e.type==="blob"&&e.mode==="100644"&&e.size<=1000000,"Unsupported source asset: "+e.path);
  const b=api("repos/"+SOURCE+"/git/blobs/"+e.sha);check(b.encoding==="base64","Unsupported source encoding");
  const s=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(Buffer.from(b.content,"base64"));check(sha(s)===e.sha,"Source blob hash mismatch");
  check(dest[0]==="config"&&!result.config.has(dest[1]),"Invalid or duplicate bundle path");result.config.set(dest[1],s);
 }
 if(onlyPaths){check(onlyPaths.every(p=>result.config.has(p)),"Incomplete recovery tool bundle");return result}
 for(const p of ["core/config/system-installation.json","core/config/project-templates.json","core/config/workspace-template.json","core/config/product-template.json","core/tools/workspace-provisioning-plan.mjs","core/tools/workspace-business-setup.mjs","core/tools/workspace-document-policy.mjs","core/tools/run-workspace-document-center.mjs","core/tools/run-workspace-access.mjs","core/tools/workspace-access-policy.mjs","core/tools/workspace-access-native.mjs","core/docs/access-administration.md","core/tools/run-workspace-access-gateway.mjs","core/tools/run-workspace-access-activation.mjs","core/tools/workspace-access-event.mjs","core/tools/workspace-access-broker.mjs",".github/workflows/aio-workspace-access.yml"])check(result.config.has(p),"Missing required configuration: "+p);
 check(result.config.has("core/references/repository-manifest.json")&&result.config.has("core/references/operating-contract.md")&&result.config.has("core/config/workspace-modules.json")&&result.config.has("core/tools/run-workspace-provisioning.mjs")&&result.config.has("core/tools/workspace-owner-pilot.mjs")&&result.config.has("core/tools/run-workspace-acceptance.mjs")&&result.config.has("core/docs/production-acceptance.md")&&result.config.has(".github/workflows/aio-workspace-sync.yml")&&result.config.has(".github/workflows/aio-workspace-request-preview.yml")&&result.config.has(".github/workflows/aio-workspace-provisioning.yml")&&result.config.has("core/tools/run-workspace-gateway-activation.mjs")&&result.config.has("core/tools/workspace-runtime-settings.mjs")&&result.config.has("core/tools/run-workspace-runtime-config.mjs")&&result.config.has("core/tools/workspace-request-intake.mjs")&&["config"].every(k=>result[k].has(".github/workflows/aio-system-update-check.yml")&&result[k].has("core/tools/run-system-update-automatic.mjs")),"Incomplete generation 2 package");
 return result;
}
async function ask(prompt){const r=createInterface({input:stdin,output:stdout});try{return (await r.question(prompt)).trim()}finally{r.close()}}
async function withTools(files,callback){
 const temp=mkdtempSync(join(tmpdir(),"aio-business-setup-"));
 try{for(const [p,content] of files.config){if(!/^core\/tools\/[a-z0-9-]+\.mjs$/.test(p))continue;writeFileSync(join(temp,p.split("/").at(-1)),content,{mode:0o600})}return await callback(temp)}finally{rmSync(temp,{recursive:true,force:true})}
}

/** Disposable reset of an installation-bound registry; preserve the organization. */
export function resetRegistryPlan(o,registry,receipt,repos,projects,teams){
 check(/-sandbox$/i.test(o.organization)&&id(o.organizationId)&&o.organizationId!=="362847975","Reset requires a disposable sandbox");
 check(registry?.schemaVersion===2&&same(registry.organization,o.organization)&&registry.organizationId===o.organizationId,"Registry identity mismatch");
 const cfg=registry.systemRepositories?.config;
 check(cfg?.name===NAMES.config&&id(cfg.id)&&receipt?.schemaVersion===2&&receipt.repositoryKind==="config"&&receipt.organizationId===o.organizationId&&receipt.repositoryId===cfg.id&&/^[a-f0-9]{40}$/.test(receipt.sourceCommit??""),"Installation receipt mismatch");

 const doc=registry.documentation??{};
 const expected=[...Object.values(registry.systemRepositories),...Object.values(registry.repositories??{}),...([doc.internal,doc.publicHub].filter(Boolean)),...Object.values(doc.publicGuides??{})];
 const names=new Set(),ids=new Set();
 for(const x of expected){
  check(x&&id(x.id)&&typeof x.nodeId==="string"&&typeof x.name==="string"&&!names.has(x.name.toLowerCase())&&!ids.has(x.id),"Invalid or duplicate registry binding");
  names.add(x.name.toLowerCase());ids.add(x.id);
 }
 check(repos.length===expected.length,"Unregistered or missing repository; reset refused");
 const repositories=expected.map(x=>{
  const r=repos.find(y=>String(y.id)===x.id);
  check(r&&r.name===x.name&&r.node_id===x.nodeId&&String(r.owner?.id)===o.organizationId&&same(r.owner?.login,o.organization)&&r.permissions?.admin===true&&!r.fork&&!r.archived,"Repository identity/access mismatch: "+x.name);
  const publicDoc=doc.publicHub?.id===x.id||Object.values(doc.publicGuides??{}).some(d=>d.id===x.id);
  check(publicDoc?r.visibility==="public"&&!r.private:r.visibility==="private"&&r.private,"Repository visibility mismatch: "+x.name);
  return {id:x.id,name:x.name,nodeId:x.nodeId,visibility:r.visibility};
 }).sort((a,b)=>a.id===cfg.id?1:b.id===cfg.id?-1:a.name.localeCompare(b.name));
 const bindings=Object.values(registry.projects??{});
 check(projects.length===bindings.length&&new Set(bindings.map(x=>x.id)).size===bindings.length,"Unregistered or missing Project; reset refused");
 const bound=bindings.map(x=>{
  const p=projects.find(y=>y.id===x.id);
  check(p&&p.title===x.title&&p.number===x.number&&!p.public,"Project identity/visibility mismatch");
  return {id:p.id,title:p.title,number:p.number,updatedAt:p.updatedAt};
 }).sort((a,b)=>a.number-b.number);
 const teamPlan=resetTeamPlan(teams,registry.teams??{},repositories);
 return {organization:o.organization,organizationId:o.organizationId,configId:cfg.id,repositories,projects:bound,teams:teamPlan};
}
/** Include all explicitly reviewed disposable-sandbox teams, including legacy unregistered teams. */
export function resetTeamPlan(teams,registered,repositories){
 check(Array.isArray(teams)&&registered&&typeof registered==="object","Incomplete Teams inventory");
 const ids=new Set(),slugs=new Set(),repoIds=new Set(repositories.map(r=>r.id));
 for(const t of teams){
  check(id(t.id)&&typeof t.nodeId==="string"&&t.nodeId&&typeof t.slug==="string"&&t.slug&&typeof t.name==="string"&&t.name&&!ids.has(t.id)&&!slugs.has(t.slug),"Invalid or duplicate Teams identity");
  check(Array.isArray(t.members)&&Array.isArray(t.repositories)&&t.repositories.every(r=>repoIds.has(r.id)),"Team has unreviewed repository access");
  check(t.members.every(m=>id(m.id)&&typeof m.login==="string"&&["member","maintainer"].includes(m.role)),"Incomplete team membership");
  ids.add(t.id);slugs.add(t.slug);
 }
 const registeredIds=new Set();
 for(const t of Object.values(registered)){
  check(t&&id(t.id)&&teams.some(x=>x.id===String(t.id)&&(!t.slug||x.slug===t.slug)&&(!t.nodeId||x.nodeId===t.nodeId)),"Registered team identity mismatch");
  registeredIds.add(String(t.id));
 }
 const depths=new Map();
 for(const t of teams){
  let cursor=t,depth=0;const seen=new Set([t.id]);
  while(cursor.parentId){
   check(ids.has(cursor.parentId)&&!seen.has(cursor.parentId),"Incomplete or cyclic team hierarchy");
   seen.add(cursor.parentId);cursor=teams.find(x=>x.id===cursor.parentId);depth++;
  }
  depths.set(t.id,depth);
 }
 return teams.map(t=>({...t,registered:registeredIds.has(t.id)})).sort((a,b)=>depths.get(b.id)-depths.get(a.id)||a.slug.localeCompare(b.slug));
}
function resetPages(path,key){
 const pages=JSON.parse(gh(["api","--hostname","github.com","--paginate","--slurp",path+(path.includes("?")?"&":"?")+"per_page=100"]));
 check(Array.isArray(pages)&&pages.every(p=>Array.isArray(key?p[key]:p)),"Incomplete reset inventory");
 return pages.flatMap(p=>key?p[key]:p);
}
function resetTeams(o){
 const root="orgs/"+o.organization+"/teams";
 return resetPages(root).map(t=>{
  check(typeof t.slug==="string"&&t.slug&&id(t.id),"Incomplete team identity");
  const endpoint=root+"/"+encodeURIComponent(t.slug),d=api(endpoint);
  check(String(d.id)===String(t.id)&&d.slug===t.slug&&d.node_id===t.node_id,"Team identity changed");
  const members=resetPages(endpoint+"/members?role=all"),maintainers=new Set(resetPages(endpoint+"/members?role=maintainer").map(m=>String(m.id)));
  return {id:String(d.id),nodeId:d.node_id,slug:d.slug,name:d.name,privacy:d.privacy,parentId:d.parent?String(d.parent.id):null,members:members.map(m=>({id:String(m.id),login:m.login,role:maintainers.has(String(m.id))?"maintainer":"member"})).sort((a,b)=>a.id.localeCompare(b.id)),repositories:resetPages(endpoint+"/repos").map(r=>({id:String(r.id),name:r.full_name,permissions:r.permissions??null})).sort((a,b)=>a.id.localeCompare(b.id))};
 });
}
function resetGraph(query,variables){
 const r=api("graphql","POST",{query,variables});check(r?.data&&!r.errors?.length,"Project API error");return r.data;
}
function resetProjects(o){
 let after=null,out=[];
 do{
  const r=resetGraph("query($org:String!,$after:String){organization(login:$org){databaseId projectsV2(first:100,after:$after){nodes{id title number public updatedAt} pageInfo{hasNextPage endCursor}}}}",{org:o.organization,after}).organization;
  check(String(r?.databaseId)===o.organizationId&&r.projectsV2?.pageInfo,"Project inventory identity mismatch");
  out.push(...r.projectsV2.nodes);after=r.projectsV2.pageInfo.hasNextPage?r.projectsV2.pageInfo.endCursor:null;
  check(!r.projectsV2.pageInfo.hasNextPage||after,"Incomplete Project pagination");
 }while(after);
 return out;
}
function resetRecord(r,path,commit){
 const b=api("repos/"+r.full_name+"/contents/"+path+"?ref="+commit);
 check(b?.encoding==="base64"&&typeof b.content==="string","Missing reset registry record");
 return JSON.parse(Buffer.from(b.content,"base64").toString("utf8"));
}
function resetSnapshot(o){
 const a=owner(o),repos=inventory(o.organization),cfg=repos.find(r=>r.name===NAMES.config);
 check(cfg,"No configuration repository; reset stopped");
 verifiedRepo(o,NAMES.config,cfg.id);
 const commit=ref(cfg),registry=resetRecord(cfg,"registry/resources.json",commit),receipt=resetRecord(cfg,"installed-version.json",commit);
 const plan=resetRegistryPlan(o,registry,receipt,repos,resetProjects(o),resetTeams(o));
 const details=plan.repositories.map(x=>{
  const r=repos.find(y=>String(y.id)===x.id);
  const runs=resetPages("repos/"+r.full_name+"/actions/runs","workflow_runs");
  check(runs.every(y=>y.status==="completed"),"Active workflow: "+x.name);
  return {...x,head:ref(r),pushedAt:r.pushed_at,updatedAt:r.updated_at};
 });
 check(details.find(x=>x.id===plan.configId)?.head===commit,"Configuration changed during reset preview");
 const allowed=new Set(details.map(x=>x.nodeId));
 for(const p of plan.projects){
  let after=null;
  do{
   const v=resetGraph("query($id:ID!,$after:String){node(id:$id){... on ProjectV2{items(first:100,after:$after){nodes{content{__typename ... on Issue{repository{id}} ... on PullRequest{repository{id}}}} pageInfo{hasNextPage endCursor}}}}}",{id:p.id,after}).node?.items;
   check(v?.pageInfo&&v.nodes.every(i=>allowed.has(i.content?.repository?.id)),"Unregistered or draft Project item; review before reset");
   after=v.pageInfo.hasNextPage?v.pageInfo.endCursor:null;check(!v.pageInfo.hasNextPage||after,"Incomplete Project item pagination");
  }while(after);
 }
 return {...plan,actorId:String(a.id),configHead:commit,repositories:details};
}
const resetHash=plan=>createHash("sha256").update(json(plan)).digest("hex");
async function runConfigurationReset(o){
 check(/-sandbox$/i.test(o.organization)&&o.organizationId!=="362847975","Reset is restricted to disposable sandbox organizations");
 const preview=resetSnapshot(o),digest=resetHash(preview);
 console.log("RESET PLAN — organization retained; reviewed Projects, teams and repositories permanently deleted:\n"+json(preview)+"SHA-256: "+digest);
 if(!o.apply){console.log("PLAN ONLY: no writes");return}
 check(stdin.isTTY,"Interactive reset confirmation required");
 console.log("Back up any needed data first. Stop all other writers and disable external automation. Public help content and repository history will also be deleted. Team memberships and grants will be removed; organization membership is preserved. The journal is not a backup.");
 if(preview.teams.some(t=>!t.registered)){
  console.log("Legacy/unregistered teams are included in this disposable sandbox only. Review every team, member and repository grant above.");
  check(await ask("Type INCLUDE LEGACY TEAMS to include those teams in the reset (no default): ")==="INCLUDE LEGACY TEAMS","Legacy team confirmation mismatch; no deletion");
 }
 const phrase="RESET "+o.organization+"/"+o.organizationId+" "+digest;
 check(await ask("Type "+phrase+" to authorize: ")===phrase,"Reset confirmation mismatch");
 const auth=spawnSync("gh",["auth","refresh","--hostname","github.com","--scopes","delete_repo,project"],{stdio:"inherit"});check(auth.status===0,"Reset authorization incomplete");
 check(resetHash(resetSnapshot(o))===digest,"Reset inventory changed; review again");
 const dir=join(homedir(),".aio-workspace-reset");mkdirSync(dir,{recursive:true,mode:0o700});
 const journal=join(dir,"reset-"+o.organizationId+"-"+Date.now()+".jsonl");
 writeFileSync(journal,JSON.stringify({event:"approved",preview,digest})+"\n",{flag:"wx",mode:0o600});
 const record=(event,value)=>appendFileSync(journal,JSON.stringify({event,value})+"\n");
 console.log("Private reset journal: "+journal);
 const projects=[...preview.projects],repositories=[...preview.repositories],teams=[...preview.teams];
 function unchanged(){
  check(String(owner(o).id)===preview.actorId,"Reset owner changed");
  const live=inventory(o.organization);
  check(live.length===repositories.length&&repositories.every(x=>{const r=live.find(y=>String(y.id)===x.id);return r&&r.name===x.name&&r.node_id===x.nodeId&&r.visibility===x.visibility&&r.permissions?.admin===true&&ref(r)===x.head&&resetPages("repos/"+r.full_name+"/actions/runs","workflow_runs").every(y=>y.status==="completed")}),"Repository inventory or activity changed");
  const ps=resetProjects(o);
  check(ps.length===projects.length&&projects.every(x=>ps.some(y=>y.id===x.id&&y.title===x.title&&y.number===x.number&&y.updatedAt===x.updatedAt&&!y.public)),"Project inventory changed");
  const currentTeams=resetTeamPlan(resetTeams(o),{},repositories).map(({registered,...t})=>t),expectedTeams=teams.map(({registered,...t})=>t);
  check(json(currentTeams)===json(expectedTeams),"Team membership, hierarchy or repository access changed");
 }
 try{
  while(projects.length){unchanged();const p=projects[0];record("delete-request",p);resetGraph("mutation($id:ID!){deleteProjectV2(input:{projectId:$id}){clientMutationId}}",{id:p.id});check(!resetProjects(o).some(x=>x.id===p.id),"Project deletion not verified");projects.shift();record("deleted",p)}
  while(teams.length){unchanged();const t=teams[0];record("delete-request",t);api("orgs/"+o.organization+"/teams/"+encodeURIComponent(t.slug),"DELETE");check(!resetTeams(o).some(x=>x.id===t.id||x.slug===t.slug),"Team deletion not verified");teams.shift();record("deleted",t)}
  while(repositories.length){unchanged();const r=repositories[0];record("delete-request",r);api("repos/"+o.organization+"/"+r.name,"DELETE");check(!inventory(o.organization).some(x=>String(x.id)===r.id||same(x.name,r.name)),"Repository deletion not verified");repositories.shift();record("deleted",r)}
  unchanged();record("complete",{});console.log("RESET VERIFIED: organization retained; no registered repositories, Projects or teams remain. Run the installer again for a fresh installation.");
 }catch(err){record("stopped",String(err.message));throw Error("Partial reset possible. Inspect journal before retry: "+journal+"; "+err.message)}
}

async function main(){
 check(Number(process.versions.node.split(".")[0])>=20,"Node 20+ required");
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Remove token/debug environment overrides");
 let args=process.argv.slice(2);
 if(!args.length||args.every(a=>["--reset","--resume-document-center","--apply"].includes(a))&&args.some(a=>a==="--reset"||a==="--resume-document-center")){
  const reset=args.includes("--reset"),resume=args.includes("--resume-document-center"),apply=!args.length||args.includes("--apply");
  check(stdin.isTTY,"Interactive terminal required");
  const auth=spawnSync("gh",["auth","status","--hostname","github.com","--active"],{encoding:"utf8"});
  if(auth.status!==0){
   const login=spawnSync("gh",["auth","login","--hostname","github.com","--web","--scopes","repo,read:org,workflow,admin:org"],{stdio:"inherit",env:{...process.env,GH_PROMPT_DISABLED:"1"}});
   check(login.status===0,"GitHub authentication incomplete");
  }
  const organization=await ask("GitHub organization to "+(reset?"reset (disposable sandbox only)":resume?"resume Document Center setup in":"install into")+" (e.g. example-sandbox). Enter its login, not a URL (required; no default): ");
  check(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(organization),"Invalid organization");
  const m=api("user/memberships/orgs/"+organization);args=["--organization",organization,"--organization-id",String(m.organization?.id),...(reset?["--reset"]:[]),...(resume?["--resume-document-center"]:[]),...(apply?["--apply"]:[])];
 }
 const o=parseConfigurationArgs(args);if(o.reset){await runConfigurationReset(o);return}const actor=owner(o);
 if(o.resumeDocumentCenter){
  const cfg=inventory(o.organization).find(r=>r.name===NAMES.config);
  check(cfg,"Existing configuration required; no fresh installation");
  verifiedRepo(o,NAMES.config,cfg.id);
  const head=ref(cfg),receipt=resetRecord(cfg,"installed-version.json",head);
  check(receipt.layout==="single-config"&&receipt.version==="0.4.0"&&receipt.repositoryId===String(cfg.id)&&receipt.organizationId===o.organizationId,"Existing installation mismatch; reviewed recovery required");
  await withTools(bundles(documentRecoveryTools.map(p=>"core/tools/"+p)),async temp=>{
   const {runDocumentCenter}=await import(pathToFileURL(join(temp,"run-workspace-document-center.mjs")).href);
   await runDocumentCenter([o.organization,o.organizationId,String(cfg.id),"internal",...(o.apply?["--apply"]:[])],ask);
  });
  return;
 }
 const plan=systemInventoryPlan(inventory(o.organization)),files=bundles();
 const policy=JSON.parse(files.config.get("core/config/system-installation.json"));
 check(policy.repositories.config===NAMES.config&&Object.keys(policy.repositories).length===1&&policy.installation.layout==="single-config"&&policy.installation.createOperationalResources===false,"Unexpected system policy");
 console.log("CONFIGURATION-ONLY PREVIEW | "+o.organization+" ("+o.organizationId+")\n"+plan.map(p=>p.name+" — private").join("\n")+"\nOperational resources: 0; no projects, teams, tasks or products. Source: "+PIN);
 if(!o.apply){console.log("PLAN ONLY: no writes");return}
 check(stdin.isTTY,"Interactive confirmation required");
 const runtimeModule=await import("data:text/javascript;base64,"+Buffer.from(files.config.get("core/tools/workspace-runtime-settings.mjs")).toString("base64"));
 const {runtimeSettings,askRunner,askModules,runnerVariable,verifyRegisteredRunner,validateModuleCatalog}=runtimeModule;
 const catalog=validateModuleCatalog(JSON.parse(files.config.get("core/config/workspace-modules.json")));
 const planName=api("orgs/"+o.organization).plan?.name??"unknown";
 console.log("Organization plan: "+planName+" (Free supports Standard; Enhanced requires private environment support).");
 const security=(await ask("Security mode — how should optional automation credentials be protected?\n  S = Standard: repository secrets; works on GitHub Free and paid plans.\n  E = Enhanced: environment secrets; requires private environment support on your plan.\n  Press Enter for S (Standard, default).\n  Your choice (S/E): ")).toLowerCase()||"s";
 check(["s","e"].includes(security),"Choose S or E");
 check(security!=="e"||!["free"].includes(planName.toLowerCase()),"Enhanced private environment unsupported on Free; choose Standard");
 const defs=JSON.parse(files.config.get("core/config/project-templates.json")),product=JSON.parse(files.config.get("core/config/product-template.json")),blueprint=JSON.parse(files.config.get("core/config/company-blueprint.json")),master=JSON.parse(files.config.get("core/config/workspace-template.json"));
 const setup=await import("data:text/javascript;base64,"+Buffer.from(files.config.get("core/tools/workspace-business-setup.mjs")).toString("base64"));
 const yes=async(p,defaultYes=false)=>{const a=(await ask(p+"\n  Y = Yes; N = No. Press Enter for "+(defaultYes?"Yes (default)":"No (default)")+".\n  Your choice: ")).toLowerCase();check(["","y","yes","n","no"].includes(a),"Choose yes or no");return a?["y","yes"].includes(a):defaultYes};
 const requests=await yes("Create your initial products and business projects during installation?\n  Yes = choose products and projects now. No = install the core only (you can add them later).")?await setup.askBusinessSetup(ask,defs,product):[];
 const createCenter=await yes("Create the private company Document Center now?\n  Yes = create a central home for company documents and authorized document discovery.\n  No = skip the center; create it later. No public help is published.",true);
 const initial=await withTools(files,async temp=>{
  const planner=await import(pathToFileURL(join(temp,"workspace-provisioning-plan.mjs")).href);
  const result=planner.previewInitialRequests(defs,product,blueprint,master,requests);
  const repos=inventory(o.organization),names=result.flatMap(x=>x.projects.map(y=>y.repository));
  if(createCenter)names.push("document-center");
  check(new Set(names).size===names.length&&names.every(name=>!repos.some(r=>same(r.name,name))),"Initial repository name collision; stop before installation");
  if(requests.length){const native=await import(pathToFileURL(join(temp,"workspace-native.mjs")).href);const existing=native.orgProjects(o.organization);check(result.every(x=>x.projects.every(p=>!existing.all.some(q=>same(q.title,p.title)))),"Initial Project title collision; stop before installation")}
  return result;
 });
 console.log("Business setup preview (private only): "+json({productsAndProjects:initial,documentCenter:createCenter,publicHelp:"not created; explicit later publication required"}));
 let modules=setup.suggestedModules(requests,defs,product,catalog);
 console.log("Suggested optional management modules: "+(modules.join(", ")||"none")+"; core management is included. This does not grant permissions.");
 if(await yes("Customize optional management modules?\n  Yes = review and change each optional capability. No = keep the suggested selection. Core management remains included."))modules=await askModules(ask,modules,catalog);
 console.log("Capabilities can be changed later by the administrator without reinstalling.");
 const automation=await askRunner(ask,"Automation"),cicd=modules.includes("cicd-management")?await askRunner(ask,"CI/CD"):null;
 const runtime=runtimeSettings({securityMode:security==="e"?"enhanced":"standard",automation,cicd,modules},catalog);
 console.log("Runtime settings (no credentials): "+json(runtime));
 check(await ask("Type "+o.organization+"/"+o.organizationId+" to approve creating the one private system repository. Exact text required; Enter alone cancels: ")===o.organization+"/"+o.organizationId,"Confirmation mismatch");
 owner(o);systemInventoryPlan(inventory(o.organization));
 const receipts={};
 for(const p of plan){
  owner(o);check(!inventory(o.organization).some(r=>same(r.name,p.name)),"Concurrent repository collision");
  const {key,...body}=p,created=api("orgs/"+o.organization+"/repos","POST",body);
  console.log("SYSTEM REPOSITORY CREATED: "+p.name+" ID "+created.id+"; preserve this receipt");
  const r=verifiedRepo(o,p.name,created.id);receipts[key]={id:String(r.id),nodeId:r.node_id,name:r.name,commit:null};
 }
 const cfg=receipts.config;
 const registry={schemaVersion:2,organization:o.organization,organizationId:o.organizationId,systemRepositories:{config:{id:cfg.id,nodeId:cfg.nodeId,name:cfg.name}},repositories:{},projects:{},products:{},teams:{}};
 for(const k of ["config"]){
  const f=files[k];f.set("installed-version.json",json({schemaVersion:2,version:policy.version,sourceCommit:PIN,repositoryKind:k,layout:"single-config",organizationId:o.organizationId,repositoryId:receipts[k].id,distribution:"candidate"}));
  f.set("update-policy.json",json(policy.updates));
  f.set("custom/README.md","# Organization-owned customizations\nPreserved by future managed updates.\n");
  f.set("README.md","# "+receipts[k].name+"\nPrivate All-in-One Workspace system repository. Managed files are under core/. Do not store credentials here.\n" );
 }
 files.config.set("custom/runtime-settings.json",json(runtime));files.config.set("registry/resources.json",json(registry));files.config.set("registry/request-policy.json",json({schemaVersion:1,enabled:true,organizationId:o.organizationId,configRepositoryId:cfg.id,submitterIds:[String(actor.id)],mode:"preview-only"}));files.config.set("catalog/README.md","# Organization catalog\nEmpty on installation. Provision only on approved request.\n");
 for(const k of ["config"]){owner(o);const r=verifiedRepo(o,receipts[k].name,receipts[k].id);receipts[k].commit=install(r,files[k]);console.log("SYSTEM REPOSITORY VERIFIED: "+r.full_name+" "+receipts[k].commit)}
 const target=o.organization+"/"+cfg.name;
 const set=(name,value)=>gh(["variable","set",name,"--repo",target,"--body",value]);
 owner(o);
 set("AIO_RUNTIME_READY","false");
 set("AIO_SECURITY_MODE",runtime.securityMode);
 set("AIO_AUTOMATION_RUNNER",runnerVariable(runtime.automation));
 set("AIO_CICD_RUNNER",runnerVariable(runtime.cicd));
 let ready=runtime.automation.mode==="hosted";
 if(!ready){
  console.log("Register the dedicated Linux runner at https://github.com/"+target+"/settings/actions/runners/new . Use label "+runtime.automation.labels[2]+". A runner connects outbound to GitHub; host reference is inventory only.");
  if(/^y(es)?$/i.test(await ask("Is your self-hosted Linux runner already registered and online?\n  Y = check the runner now and enable runtime if verified.\n  N = finish runner setup later; automation stays disabled.\n  Press Enter for N (No, default).\n  Your choice: "))){
   try{
    const pages=JSON.parse(gh(["api","--hostname","github.com","--paginate","--slurp","repos/"+target+"/actions/runners?per_page=100"]));
    check(Array.isArray(pages)&&pages.every(p=>Array.isArray(p.runners)),"Incomplete runner inventory");verifyRegisteredRunner(pages.flatMap(p=>p.runners),runtime.automation);ready=true;
   }catch(e){console.log("Runner not verified: "+e.message+"; runtime remains disabled. Finish setup with run-workspace-runtime-config.mjs --apply.")}
  }
 }
 if(ready)set("AIO_RUNTIME_READY","true");
 const vars=Object.fromEntries(JSON.parse(gh(["variable","list","--repo",target,"--json","name,value"])).map(v=>[v.name,v.value]));
 check(vars.AIO_RUNTIME_READY===String(ready)&&vars.AIO_SECURITY_MODE===runtime.securityMode&&vars.AIO_AUTOMATION_RUNNER===runnerVariable(runtime.automation)&&vars.AIO_CICD_RUNNER===runnerVariable(runtime.cicd),"Runtime variable readback failed; inspect installation before retry");
 console.log("CONFIGURATION-ONLY INSTALL VERIFIED: one private system repository, empty operational registry. Runtime "+(ready?"READY":"PENDING RUNNER")+". ");
 if(!ready)console.log("Activate Apps after runner verification. If CI/CD is enabled, its preference is saved; register a separate build runner when a software repository is available.");
 if(createCenter||requests.length){
  console.log("Starting the separately approved business setup. Each native write requires its own displayed digest. No public content or permissions are created.");
  await withTools(files,async temp=>{
   const baseArgs=[o.organization,o.organizationId,cfg.id];
   if(createCenter){
    const {runDocumentCenter}=await import(pathToFileURL(join(temp,"run-workspace-document-center.mjs")).href);
    await runDocumentCenter([...baseArgs,"internal","--apply"],ask);
   }
   if(requests.length){
    const {runProvisioning}=await import(pathToFileURL(join(temp,"run-workspace-provisioning.mjs")).href);
    for(let i=0;i<requests.length;i++){const p=join(temp,"request-"+i+".json");writeFileSync(p,json(requests[i]),{mode:0o600});await runProvisioning([...baseArgs,p,...(/-sandbox$/i.test(o.organization)?[]:["--owner-pilot"]),"--apply"],ask)}
   }
  });
  console.log("INITIAL BUSINESS SETUP VERIFIED. Public help remains opt-in.");
 }
 if(ready&&/-sandbox$/i.test(o.organization)&&/^y(es)?$/i.test(await ask("Set up the private synchronization GitHub App now?\n  Y = configure synchronization between registered work items and Projects.\n  N = skip App setup for now; core installation remains available.\n  Press Enter for N (No, default).\n  Your choice: "))){
  const temp=mkdtempSync(join(tmpdir(),"aio-workspace-app-"));
  try{
   const needed=["workspace-native.mjs","github-app-manifest.mjs","workspace-app-scope.mjs","workspace-sync-policy.mjs","run-workspace-app-activation.mjs"];
   for(const p of needed){const content=files.config.get("core/tools/"+p);check(typeof content==="string","Missing reviewed activation helper");writeFileSync(join(temp,p),content,{mode:0o600})}
   const result=spawnSync(process.execPath,[join(temp,"run-workspace-app-activation.mjs"),o.organization,o.organizationId,cfg.id,"--apply"],{stdio:"inherit",windowsHide:true});
   check(!result.error&&result.status===0,"System repositories installed; App activation incomplete. Preserve the existing App and repository IDs; do not reinstall.")
  }finally{rmSync(temp,{recursive:true,force:true})}
 }
 if(ready&&/-sandbox$/i.test(o.organization)&&/^y(es)?$/i.test(await ask("Configure the separate provisioning GitHub App now?\n  Y = configure the App for approved resource-creation requests using your selected security mode.\n  N = skip for now; use the approved local owner procedure when needed.\n  Press Enter for N (No, default).\n  Your choice: "))){
  const temp=mkdtempSync(join(tmpdir(),"aio-workspace-gateway-"));
  try{
   const needed=["workspace-native.mjs","workspace-gateway-policy.mjs","workspace-gateway-broker.mjs","workspace-runtime-settings.mjs","run-workspace-gateway-activation.mjs"];
   for(const p of needed){const content=files.config.get("core/tools/"+p);check(typeof content==="string","Missing reviewed gateway helper");writeFileSync(join(temp,p),content,{mode:0o600})}
   const result=spawnSync(process.execPath,[join(temp,"run-workspace-gateway-activation.mjs"),o.organization,o.organizationId,cfg.id,"--apply"],{stdio:"inherit",windowsHide:true});
   check(!result.error&&result.status===0,"Core installation preserved; gateway activation incomplete. Inspect existing App/environment and repository IDs before retrying.")
  }finally{rmSync(temp,{recursive:true,force:true})}
 }
 console.log("Core installation complete. Live gateway, synchronization and signed update acceptance remain candidate gates.");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error("STOPPED: "+e.message);process.exitCode=1});
