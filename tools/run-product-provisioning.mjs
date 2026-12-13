#!/usr/bin/env node
// Owner-operated live product delta. Never adopt by name, delete, or grant access.
import {readFileSync,writeFileSync,appendFileSync,mkdirSync} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import {api,gql,mutation,inventory,orgProjects,listRest,branchCommit,treeMap,verifyRepo,verifyPrivateRepo,installFiles,configureLabels,readProject,ensureFields,configureProjectStructure,projectStructure,repositoryPolicyAssets,blobSha} from "../installer/bootstrap.mjs";
import * as canonical from "./canonical-policy.mjs";
import {buildProductDelta,productOptions,verifyProductOptions} from "./product-provisioning.mjs";
import {effectiveProductState,productStatePath} from "./product-state.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const pretty=x=>JSON.stringify(x,null,2)+"\n";
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const same=(a,b)=>a.toLowerCase()===b.toLowerCase();
const auditPath=".github/workflows/aio-audit-work-item.yml";
async function main(){
 check(Number(process.versions.node.split(".")[0])>=20,"Node 20+ required");
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use existing authenticated gh login");
 const args=process.argv.slice(2),apply=args.at(-1)==="--apply";if(apply)args.pop();
 check(args.length===4,"Usage: node tools/run-product-provisioning.mjs ORGANIZATION ORG_ID BOOTSTRAP_ID REQUEST.json [--apply]");
 const [organization,organizationId,bootstrapId,requestPath]=args;
 check(/^[a-z0-9][a-z0-9-]*-sandbox$/i.test(organization)&&[organizationId,bootstrapId].every(x=>/^[1-9][0-9]*$/.test(x)),"Disposable sandbox required");
 const o={organization,organizationId,resumeRepositoryId:bootstrapId,prefix:"aio-poc-"},target=organization+"/company-config";
 const actor=api("user"),org=api("orgs/"+organization);
 const authorize=()=>{const m=api("user/memberships/orgs/"+organization),a=api("orgs/"+organization);check(m.state==="active"&&m.role==="admin"&&String(m.user?.id)===String(actor.id)&&String(m.organization?.id)===organizationId&&String(a.id)===organizationId&&same(a.login,organization)&&a.default_repository_permission==="none","Owner and organization base permission none required")};
 authorize();
 const boot=api("repos/"+target);verifyRepo(boot,o);
 const parent=branchCommit(target,boot),tree=treeMap(target,parent.tree.sha);
 const get=(path,repo=target,ref=parent.sha)=>{const f=api("repos/"+repo+"/contents/"+path+"?ref="+encodeURIComponent(ref));check(f.type==="file"&&f.encoding==="base64","Invalid source file");const content=Buffer.from(f.content,"base64").toString("utf8");check(blobSha(content)===f.sha,"Source hash mismatch");return {sha:f.sha,content}};
 const getJSON=path=>JSON.parse(get(path).content);
 const baseReceipt=get("config/deployment/installation-state.json"),baseRegistry=JSON.parse(baseReceipt.content);
 check(baseRegistry.organizationId===organizationId&&baseRegistry.bootstrapId===bootstrapId&&baseRegistry.prefix===o.prefix,"Registry scope mismatch");
 const master=getJSON("config/workspace-template.json"),blueprint=getJSON("config/company-blueprint.json"),policy=getJSON("config/business-rules.json"),baseCompany=getJSON("examples/company.example.json");
 for(const p of ["config/workspace-template.json","config/company-blueprint.json","config/business-rules.json","examples/company.example.json"])check(get(p).sha===get(p,"Zhivixa/All-in-One-Workspace",baseRegistry.sourceCommit).sha,"Installed definition drift: "+p);
 const template=JSON.parse(readFileSync(new URL("../config/product-template.json",import.meta.url),"utf8"));
 const request=JSON.parse(readFileSync(requestPath,"utf8")),previous=tree.has(productStatePath)?getJSON(productStatePath):null;
 const current=effectiveProductState(baseCompany,baseRegistry,baseReceipt.sha,previous),old=current.records[request.key]??null;
 const delta=buildProductDelta(template,blueprint,current.company,current.records,request);
 check(old||!tree.has("catalog/products/"+request.key+".json"),"Unbound catalog file");
 if(old)check(eq(getJSON("catalog/products/"+request.key+".json"),old),"Product file drift");
 const native=structuredClone(current.registry),company=delta.company;
 let guard;
 const guardPath="tools/workflow-execution-guard.mjs";
 if(tree.has(guardPath)&&baseRegistry.sourceCommit!=="c1b57956db1480dfbcfd033e6fd06316d710d810"){
  const installed=get(guardPath),source=get(guardPath,"Zhivixa/All-in-One-Workspace",baseRegistry.sourceCommit);
  check(installed.sha===source.sha,"Execution guard source drift");
  guard=(await import("data:text/javascript;base64,"+Buffer.from(installed.content,"utf8").toString("base64"))).workflowExecutionGuard;
  check(typeof guard==="function","Missing execution guard");
 }
 const plan=(c)=>({master,blueprint,company:c,canonical:{module:canonical,policy},guard});
 const roleOf=r=>blueprint.repositoryRoles.find(x=>x.key===r.role),profileOf=p=>blueprint.projectProfiles.find(x=>x.key===p.profile);
 const active=dest=>["queued","in_progress","waiting","requested","pending"].some(status=>api("repos/"+dest+"/actions/runs?status="+status+"&per_page=1").total_count>0);
 const assets=r=>{const role=roleOf(r),m=new Map([["AIO-ROLE.md",get("starter/repository-roles/"+r.role+"/README.md").content],["AIO-CHECKLISTS.md",get("starter/checklists.md").content],[auditPath,repositoryPolicyAssets(plan(company),role,r).audit]]);for(const f of role.forms)m.set(".github/ISSUE_TEMPLATE/"+f+".yml",get("starter/issue-forms/"+f+".yml").content);return m};
 const assetMap=new Map(delta.createdRepos.map(r=>[r.key,assets(r)]));
 const ensureHead=()=>{authorize();check(branchCommit(target,boot).sha===parent.sha,"Operational catalog changed; stop")};
 const liveRepos=inventory(organization),projects=orgProjects(organization);
 check(projects.owner===org.node_id,"Organization GraphQL identity mismatch");
 for(const r of delta.createdRepos)check(!liveRepos.some(x=>same(x.name,o.prefix+r.name))&&!native.repositories[r.key],"Unbound repository collision: "+r.key);
 for(const p of delta.createdProjects)check(!projects.all.some(x=>same(x.title,o.prefix+p.title))&&!native.projects[p.key],"Unbound Project collision: "+p.key);
 const repoChanges=[];
 // Check all affected existing repositories, including shared support under canonical policy.
 for(const r of current.company.repositories.filter(r=>r.role!=="company-config")){
  const before=repositoryPolicyAssets(plan(current.company),roleOf(r),r),after=repositoryPolicyAssets(plan(company),roleOf(r),r);
  const selected=delta.bindings.some(x=>x.kind==="repository"&&x.key===r.key);
  if(!selected&&before.audit===after.audit)continue;
  const b=native.repositories[r.key],dest=organization+"/"+b.name,live=api("repos/"+dest);verifyPrivateRepo(live,o,b.name,b);check(live.node_id===b.nodeId,"Bound repository node drift");
  const head=branchCommit(dest,live),f=get(auditPath,dest,head.sha);
  check(f.content===before.audit||f.content===after.audit,"Existing audit not canonical: "+r.key);
  const labels=listRest("repos/"+dest+"/labels"),missing=after.labels.filter(l=>!labels.some(x=>x.name===l.name));
  check(missing.every(l=>!labels.some(x=>same(x.name,l.name))),"Label case collision");
  if(f.content!==after.audit)check(!active(dest),"Active audit blocks product change: "+r.key);
  repoChanges.push({key:r.key,id:b.id,head:head.sha,sha:f.sha,missing,auditChanged:f.content!==after.audit,desired:after.audit,labels:labels.map(l=>({id:String(l.id),name:l.name,color:l.color,description:l.description})).sort((a,b)=>a.name.localeCompare(b.name))});
 }
 const existingProjects=[];
 for(const pk of delta.record.projectKeys.filter(k=>!delta.createdProjects.some(x=>x.key===k))){
  const b=native.projects[pk],def=company.projects.find(x=>x.key===pk);
  check(b&&def,"Missing Project receipt");const p=readProject(b.id,projects.owner),structure=projectStructure(b.id,projects.owner);
  check(p.title===b.title&&eq(structure.repositories.nodes.map(x=>x.id).sort(),[...b.repositoryNodeIds].sort()),"Project identity/link drift");
  const field=p.fields.nodes.filter(f=>f.name==="Product"),receipt=b.fields.filter(f=>f.name==="Product");
  check(field.length===1&&receipt.length===1&&field[0].id===receipt[0].id&&field[0].dataType==="SINGLE_SELECT"&&eq(field[0].options.map(x=>({id:x.id,name:x.name})),receipt[0].options),"Product field/option drift");
  const oldName=old?.projectKeys.includes(pk)?old.name:null,options=productOptions(field[0].options,oldName,delta.record.name);
  if(oldName)check(field[0].options.some(x=>x.name===oldName),"Previously bound Product option missing");
  existingProjects.push({key:pk,id:b.id,fieldId:field[0].id,before:field[0].options,options,changed:!eq(field[0].options,options)});
 }
 if(existingProjects.some(p=>p.changed)){const schema=gql('query{__type(name:"ProjectV2SingleSelectFieldOptionInput"){inputFields{name}}}');check(schema.__type?.inputFields?.some(x=>x.name==="id"),"Native option ID preservation unavailable");}
 const preview={actor:String(actor.id),baseRegistrySha:baseReceipt.sha,head:parent.sha,record:delta.record,newRepositories:delta.createdRepos.map(r=>({key:r.key,name:o.prefix+r.name,role:r.role})),newProjects:delta.createdProjects.map(p=>({key:p.key,title:o.prefix+p.title,profile:p.profile,repositoryKeys:p.repositoryKeys})),repoChanges,existingProjects,retained:delta.retained};
 const hash=digest(preview);
 console.log(pretty({...preview,repoChanges:repoChanges.map(({desired,labels,...r})=>r),digest:hash,accessGrants:0,deletions:0}));
 if(!apply){console.log("PLAN ONLY: no resources changed.");return}
 check(stdin.isTTY,"Interactive authorization required");
 const phrase="PROVISION PRODUCT "+organization+"/"+organizationId+" "+hash;
 const rl=createInterface({input:stdin,output:stdout});let answer;try{answer=await rl.question("Type "+phrase+" to authorize: ")}finally{rl.close()}
 check(answer===phrase,"Confirmation mismatch");
 ensureHead();
 const dir=join(homedir(),".aio-product-provisioning");mkdirSync(dir,{recursive:true,mode:0o700});const journal=join(dir,request.key+"-"+Date.now()+".jsonl");
 writeFileSync(journal,JSON.stringify({event:"planned",preview})+"\n",{flag:"wx",mode:0o600});const receipt=(event,data)=>{appendFileSync(journal,JSON.stringify({event,data})+"\n");console.log(event+" "+JSON.stringify(data))};
 for(const r of delta.createdRepos){
  ensureHead();const name=o.prefix+r.name;check(!inventory(organization).some(x=>same(x.name,name)),"New repository collision");
  const made=api("orgs/"+organization+"/repos","POST",{name,private:true,auto_init:true,has_issues:true,has_wiki:false,description:"All-in-One Workspace | "+roleOf(r).description});
  receipt("REPOSITORY_CREATED",{key:r.key,id:String(made.id),name});
  const live=api("repos/"+organization+"/"+name);verifyPrivateRepo(live,o,name,made);
  native.repositories[r.key]={id:String(live.id),nodeId:live.node_id,name,role:r.role};
  installFiles(organization+"/"+name,live,assetMap.get(r.key));configureLabels(organization+"/"+name,repositoryPolicyAssets(plan(company),roleOf(r),r).labels);
  receipt("REPOSITORY_VERIFIED",native.repositories[r.key]);
 }
 for(const change of repoChanges){
  ensureHead();const b=native.repositories[change.key],dest=organization+"/"+b.name,live=api("repos/"+dest);verifyPrivateRepo(live,o,b.name,b);
  check(branchCommit(dest,live).sha===change.head&&eq(listRest("repos/"+dest+"/labels").map(l=>({id:String(l.id),name:l.name,color:l.color,description:l.description})).sort((a,b)=>a.name.localeCompare(b.name)),change.labels),"Existing repository changed since preview");
  for(const label of change.missing){const x=api("repos/"+dest+"/labels","POST",label);receipt("LABEL_CREATED",{key:change.key,id:String(x.id),name:x.name});check(x.name===label.name&&x.color.toLowerCase()===label.color&&x.description===label.description,"Label receipt mismatch")}
  if(change.auditChanged){check(!active(dest)&&branchCommit(dest,live).sha===change.head,"Audit changed or active");const u=api("repos/"+dest+"/contents/"+auditPath,"PUT",{message:"Update canonical product audit",sha:change.sha,branch:live.default_branch,content:Buffer.from(change.desired).toString("base64")});receipt("AUDIT_UPDATED",{key:change.key,commit:u.commit.sha});check(get(auditPath,dest,branchCommit(dest,live).sha).content===change.desired,"Audit readback failed")}
  const labels=listRest("repos/"+dest+"/labels");check(change.missing.every(l=>labels.some(x=>x.name===l.name&&x.color.toLowerCase()===l.color&&x.description===l.description))&&change.labels.every(l=>labels.some(x=>String(x.id)===l.id&&x.name===l.name&&x.color===l.color&&x.description===l.description)),"Label readback failed");
 }
 for(const p of delta.createdProjects){
  ensureHead();const title=o.prefix+p.title;check(!orgProjects(organization).all.some(x=>same(x.title,title)),"New Project collision");
  const made=mutation("createProjectV2","CreateProjectV2Input",{ownerId:projects.owner,title},"projectV2{id title number public}").projectV2;
  receipt("PROJECT_CREATED",{key:p.key,id:made.id,title});
  check(made.public===false&&made.title===title,"New Project is not private");
  native.projects[p.key]={id:made.id,number:made.number,title,fields:[]};
  const profile=profileOf(p);native.projects[p.key].fields=ensureFields(readProject(made.id,projects.owner),profile,master,[delta.record],projects.owner);
  configureProjectStructure(p,profile,blueprint,native,projects.owner);receipt("PROJECT_VERIFIED",native.projects[p.key]);
 }
 for(const p of existingProjects.filter(x=>x.changed)){
  ensureHead();const live=readProject(p.id,projects.owner).fields.nodes.find(x=>x.id===p.fieldId);
  check(eq(live.options,p.before),"Product options changed since preview");
  mutation("updateProjectV2Field","UpdateProjectV2FieldInput",{fieldId:p.fieldId,singleSelectOptions:p.options},"projectV2Field{... on ProjectV2SingleSelectField{id}}");
  const after=readProject(p.id,projects.owner).fields.nodes.find(x=>x.id===p.fieldId);verifyProductOptions(p.before,p.options,after.options);
  native.projects[p.key].fields.find(f=>f.id===p.fieldId).options=after.options.map(x=>({id:x.id,name:x.name}));receipt("PRODUCT_OPTION_VERIFIED",{key:p.key,fieldId:p.fieldId,options:after.options.map(x=>({id:x.id,name:x.name}))});
 }
 ensureHead();
 const state={schemaVersion:1,baseRegistrySha:baseReceipt.sha,organizationId,bootstrapId,sourceCommit:baseRegistry.sourceCommit,company,registry:native,records:{...current.records,[delta.record.key]:delta.record}};
 effectiveProductState(baseCompany,baseRegistry,baseReceipt.sha,state);
 const entries=[{path:productStatePath,mode:"100644",type:"blob",content:pretty(state)},{path:"catalog/products/"+delta.record.key+".json",mode:"100644",type:"blob",content:pretty(delta.record)}];
 if(entries.every(e=>tree.get(e.path)===blobSha(e.content))){receipt("VERIFIED",{status:"VERIFIED",createdRepositories:0,createdProjects:0,catalogChanged:false});return}
 const t=api("repos/"+target+"/git/trees","POST",{base_tree:parent.tree.sha,tree:entries}),map=treeMap(target,t.sha);
 check(entries.every(e=>map.get(e.path)===blobSha(e.content)),"Catalog tree readback mismatch");
 const commit=api("repos/"+target+"/git/commits","POST",{message:"Record verified product "+delta.record.key,tree:t.sha,parents:[parent.sha]});
 ensureHead();api("repos/"+target+"/git/refs/heads/"+encodeURIComponent(boot.default_branch),"PATCH",{sha:commit.sha,force:false});
 const end=branchCommit(target,boot);check(end.sha===commit.sha&&entries.every(e=>treeMap(target,end.tree.sha).get(e.path)===blobSha(e.content)),"Operational catalog readback failed");
 receipt("VERIFIED",{status:"VERIFIED",key:delta.record.key,createdRepositories:delta.createdRepos.length,createdProjects:delta.createdProjects.length,catalogCommit:commit.sha,accessGrants:0,deletions:0});
}
main().catch(e=>{console.error("Stopped: "+e.message+" Preserve local receipts; inspect partial changes before retry. No automatic adoption or rollback.");process.exitCode=1});
