#!/usr/bin/env node
import {docAssets} from "./workspace-document-policy.mjs";
// Owner-controlled executor. No arbitrary relay, token collection, deletion, adoption or automatic permission grants.
import {readFileSync,mkdirSync,appendFileSync,writeFileSync} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";
import {createHash,randomUUID} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import * as native from "./workspace-native.mjs";
import {planProject,planNewProduct} from "./workspace-provisioning-plan.mjs";
import {executeWorkspacePlan} from "./workspace-provisioning-executor.mjs";
import {labelsFor} from "./canonical-policy.mjs";
import {parseOwnerProvisioningArgs,verifyInstallationBinding,verifyPilotIsolation,ownerPilotLock,verifiedVariablePages} from "./workspace-owner-pilot.mjs";
import {verifyRequestContext,buildRequestPreview} from "./workspace-request-intake.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},pretty=x=>JSON.stringify(x,null,2)+"\n",same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use owner GitHub CLI authentication without token/debug overrides");
 const {organization,organizationId,configId,requestPath,apply,ownerPilot}=parseOwnerProvisioningArgs(process.argv.slice(2));
 const {actor,org}=native.verifyOwner(organization,organizationId),actorId=String(actor.id),target=organization+"/aio-workspace-config",scope={organization,organizationId};
 const boot=native.api("repos/"+target);native.verifyPrivateRepo(boot,scope,"aio-workspace-config",{id:configId});native.ownerOnlyRepository(target,actorId);
 const parent=native.branchCommit(target,boot),get=p=>native.readBoundJson(target,p,parent.sha);
 const registry=get("registry/resources.json"),installed=get("installed-version.json");
 check(registry.schemaVersion===2&&registry.organization===organization&&registry.organizationId===organizationId&&registry.systemRepositories.config.id===configId&&registry.systemRepositories.config.nodeId===boot.node_id&&installed.organizationId===organizationId&&installed.repositoryId===configId,"Installation receipt mismatch");
 const assistant=native.api("repos/"+organization+"/aio-workspace-ai-assistant");native.verifyPrivateRepo(assistant,scope,"aio-workspace-ai-assistant",registry.systemRepositories.assistant);
 check(assistant.node_id===registry.systemRepositories.assistant.nodeId,"Assistant receipt mismatch");
 const assistantHead=native.branchCommit(assistant.full_name,assistant),av=native.readBoundJson(assistant.full_name,"installed-version.json",assistantHead.sha);
 verifyInstallationBinding({organization,organizationId,configId,config:boot,assistant,registry,installed,av});
 const pilotGuard=()=>{if(!ownerPilot)return;native.assistantReadOnlyAudience(assistant.full_name,actorId);check(native.branchCommit(assistant.full_name,assistant).sha===assistantHead.sha,"Assistant changed during owner pilot");const vars=r=>verifiedVariablePages(JSON.parse(native.gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp","repos/"+r+"/actions/variables?per_page=100"])));verifyPilotIsolation(vars(target),vars(assistant.full_name),new Set(native.treeMap(target,parent.tree.sha).keys()));};
 pilotGuard();
 const conf=p=>get("core/config/"+p),defs=conf("project-templates.json"),blue=conf("company-blueprint.json"),master=conf("workspace-template.json"),policy=conf("business-rules.json"),productTemplate=conf("product-template.json");
 const prRef=requestPath.match(/^pr:([1-9][0-9]*)@([a-f0-9]{40})$/);
 const queued=requestPath.match(/^(requests\/[a-z0-9-]+\.json)@([a-f0-9]{40})$/);
 let preview;
 if(prRef){
  const pr=native.api("repos/"+target+"/pulls/"+prRef[1]),changedFiles=native.api("repos/"+target+"/pulls/"+prRef[1]+"/files?per_page=2");
  const permission=native.api("repos/"+target+"/collaborators/"+encodeURIComponent(actor.login)+"/permission");
  const context=verifyRequestContext({repository:boot,registry,policy:get("registry/request-policy.json"),pr,changedFiles,actor:{id:actorId,login:actor.login},permission,baseSha:parent.sha,expectedHeadSha:prRef[2]});
  const f=native.api("repos/"+target+"/contents/"+context.path+"?ref="+context.headSha);
  check(f.type==="file"&&f.encoding==="base64"&&f.sha===context.blobSha,"Request file identity mismatch");
  preview=buildRequestPreview(context,Buffer.from(f.content,"base64"),{registry,definitions:defs,blueprint:blue,master,productTemplate,installedVersion:installed});
  console.log("VERIFIED PR PREVIEW: "+preview.reviewDigest);
 }
 const request=preview?preview.request:queued?native.readBoundJson(target,queued[1],queued[2]):JSON.parse(readFileSync(requestPath,"utf8"));
 check(request&&["project","product"].includes(request.kind)&&Object.keys(request).every(k=>["kind","request"].includes(k)),"Invalid business-level request");
 const plan=request.kind==="project"?planProject(defs,blue,master,registry,request.request):planNewProduct(defs,productTemplate,blue,master,registry,request.request);
 const projectList=plan.projects??[{project:plan.project,repository:plan.repository}],repos=native.inventory(organization),projects=native.orgProjects(organization);
 check(projects.owner===org.node_id,"Organization GraphQL identity mismatch");
 for(const x of projectList){
  check(!projects.all.some(p=>same(p.title,x.project.title)),"Unbound Project title collision: "+x.project.title);
  if(x.repository.decision==="CREATE_PRIVATE")check(!repos.some(r=>same(r.name,x.repository.name)),"Unbound repository name collision: "+x.repository.name);
 }
 const review={organization,organizationId,configId,sourceHead:parent.sha,executionMode:ownerPilot?"OWNER_PILOT":/-sandbox$/i.test(organization)?"SANDBOX":"PREVIEW_ONLY",request,plan,...(preview?{requestBinding:preview.binding,previewDigest:preview.reviewDigest}:{})},digest=createHash("sha256").update(pretty(review)).digest("hex");
 console.log(pretty(review));console.log("PLAN DIGEST: "+digest);
 if(!apply){console.log("PLAN ONLY: no resources changed");return}
 check(stdin.isTTY,"Interactive owner confirmation required");const rl=createInterface({input:stdin,output:stdout});let answer;
 const phrase=(ownerPilot?"PILOT ":"APPLY ")+digest;
 try{answer=(await rl.question("Type "+phrase+" to create the reviewed business resources (required exact confirmation; Enter alone cancels): ")).trim()}finally{rl.close()}
 check(answer===phrase,"Confirmation mismatch");
 const dir=join(homedir(),"aio-workspace-receipts");mkdirSync(dir,{recursive:true,mode:0o700});
 const journal=join(dir,"provision-"+randomUUID()+".jsonl");writeFileSync(journal,pretty({event:"PLAN",review,digest}),{flag:"wx",mode:0o600});
 console.log("Recovery journal: "+journal);
 const receipt=(event,data)=>{appendFileSync(journal,JSON.stringify({event,data})+"\n");console.log(event+" "+JSON.stringify(data))};
 let locked=false;
 const lockPath="repos/"+target+"/git/ref/tags/"+ownerPilotLock;
 const guard=()=>{native.verifyOwner(organization,organizationId,actorId);native.ownerOnlyRepository(target,actorId);check(native.branchCommit(target,boot).sha===parent.sha,"Configuration changed; stop before another write");pilotGuard();if(ownerPilot&&locked)check(native.api(lockPath).object.sha===parent.sha,"Pilot lock changed");if(preview){const pr=native.api("repos/"+target+"/pulls/"+preview.binding.prNumber);check(pr.state==="open"&&pr.head.sha===preview.binding.headSha&&pr.base.sha===preview.binding.baseSha,"Request changed; stop before another write")}};
 const verifyRepository=(bound,spec)=>{const live=native.api("repos/"+organization+"/"+spec.name);native.verifyPrivateRepo(live,scope,spec.name,bound);check(live.node_id===bound.nodeId,"Repository node drift");native.ownerOnlyRepository(live.full_name,actorId);return live};
 const getText=p=>{const f=native.api("repos/"+target+"/contents/core/"+p+"?ref="+parent.sha);check(f.encoding==="base64"&&f.type==="file","Missing installed starter");const s=Buffer.from(f.content,"base64").toString("utf8");check(native.blobSha(s)===f.sha,"Starter hash mismatch");return s};
 const adapter={guard,receipt,verifyRepository,
 createRepository:spec=>{
  check(!native.inventory(organization).some(r=>same(r.name,spec.name)),"Concurrent repository collision");
  const r=native.api("orgs/"+organization+"/repos","POST",{name:spec.name,private:true,auto_init:true,has_issues:true,has_wiki:false,description:"All-in-One Workspace | "+spec.role});
  return {id:String(r.id),nodeId:r.node_id,name:r.name};
 },
 configureRepository:(bound,x,newProduct)=>{
  const r=verifyRepository(bound,x.repository),role=blue.repositoryRoles.find(z=>z.key===x.repository.role);
  const products=Object.values(registry.products).filter(p=>p.repositoryKeys.includes(bound.key));
  const p=newProduct??registry.products[x.project.productKey];if(p&&!products.some(q=>q.key===p.key))products.push({...p,repositoryKeys:[...new Set([...p.repositoryKeys,bound.key])]});
  // Keep existing product label metadata. No cross-product support label enumeration.
  const assets=new Map([...docAssets(x.project),["AIO-ROLE.md",getText("starter/repository-roles/"+role.key+"/README.md")],["AIO-CHECKLISTS.md",getText("starter/checklists.md")]]);
  for(const f of role.forms)assets.set(".github/ISSUE_TEMPLATE/"+f+".yml",getText("starter/issue-forms/"+f+".yml"));
  guard();native.installFiles(r.full_name,r,assets);
  const labels=labelsFor(master,{products},role,bound.key,policy);
  labels.push({name:"project:"+x.project.key,color:"7057FF",description:"Canonical Project route: "+x.project.key});
  guard();native.configureLabels(r.full_name,labels);
 },
 createProject:spec=>{
  const now=native.orgProjects(organization);check(now.owner===org.node_id&&!now.all.some(p=>same(p.title,spec.title)),"Concurrent Project collision");
  const p=native.mutation("createProjectV2","CreateProjectV2Input",{ownerId:org.node_id,title:spec.title},"projectV2{id title number public url}").projectV2;
  check(p.id&&p.public===false&&p.title===spec.title,"Private Project creation mismatch");
  return {id:p.id,number:p.number,title:p.title};
 },
 configureProject:(p,spec,next,newProduct)=>{
  guard();const nativeProject=native.readProject(p.id,org.node_id),profile={...blue.projectProfiles.find(z=>z.key===spec.profile),fieldKeys:spec.fieldKeys};
  const product=newProduct??registry.products[spec.productKey],products=product?[product]:[];
  const bound={...p,fields:native.ensureFields(nativeProject,profile,master,products,org.node_id,[])};
  next.projects[spec.key]=bound;
  guard();native.configureProjectStructure(spec,profile,blue,next,org.node_id);
  check(native.readProject(p.id,org.node_id).title===spec.title,"Project title drift");delete next.projects[spec.key];
  return bound;
 },
 persist:next=>{
  const changes=new Map([["registry/resources.json",pretty(next)]]);
  if(plan.product)changes.set("catalog/products/"+plan.product.key+".json",pretty(next.products[plan.product.key]));
  else if(plan.project.productKey)changes.set("catalog/products/"+plan.project.productKey+".json",pretty(next.products[plan.project.productKey]));
  for(const x of projectList)changes.set("catalog/projects/"+x.project.key+".json",pretty(next.projects[x.project.key]));
  const commit=native.commitFiles(target,boot,parent,changes,"Provision approved workspace business resources");
  check(JSON.stringify(native.readBoundJson(target,"registry/resources.json",commit))===JSON.stringify(next),"Registry readback mismatch");
  return commit;
 }};
 if(ownerPilot){
  guard();const lock=native.api("repos/"+target+"/git/refs","POST",{ref:"refs/tags/"+ownerPilotLock,sha:parent.sha});
  check(lock.ref==="refs/tags/"+ownerPilotLock&&lock.object.sha===parent.sha,"Pilot lock not verified");locked=true;receipt("PILOT_LOCK_ACQUIRED",{ref:lock.ref,sha:parent.sha});
 }
 const result=await executeWorkspacePlan(plan,registry,adapter);
 if(ownerPilot){
  native.verifyOwner(organization,organizationId,actorId);native.ownerOnlyRepository(target,actorId);
  check(native.branchCommit(target,boot).sha===result.commit&&native.api(lockPath).object.sha===parent.sha,"Pilot completion changed; retain lock");
  native.api("repos/"+target+"/git/refs/tags/"+ownerPilotLock,"DELETE");receipt("PILOT_LOCK_RELEASED",{commit:result.commit});
 }
 console.log("PROVISIONING VERIFIED: "+result.commit+"; "+(ownerPilot?"explicit owner-operated pilot":"sandbox")+". Role grants and native view filters require separate acceptance.");
}
main().catch(e=>{console.error("STOPPED: "+e.message+". Do not blindly repeat a partial provisioning operation; inspect recovery receipts.");process.exitCode=1});
