#!/usr/bin/env node
import {docAssets} from "./workspace-document-policy.mjs";
// Trusted default-branch runner; request input is data only. Never checks out PR code.
import {appendFileSync,writeFileSync} from "node:fs";
import {readGatewayEvent,get,read} from "./workspace-gateway-event.mjs";
import {createProvisioningBroker} from "./workspace-gateway-broker.mjs";
import {verifyOwnerMembership,verifyProtectedEnvironment} from "./workspace-gateway-policy.mjs";
import {workflowExecutionGuard,requireWorkflowWrite} from "./workflow-execution-guard.mjs";
import {executeWorkspacePlan} from "./workspace-provisioning-executor.mjs";
import {labelsFor} from "./canonical-policy.mjs";
import * as n from "./workspace-native.mjs";
import {runtimeSettings} from "./workspace-runtime-settings.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},pretty=x=>JSON.stringify(x,null,2)+"\n",same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
const using=(token,fn)=>{const old=process.env.GH_TOKEN;process.env.GH_TOKEN=token;try{return fn()}finally{if(old===undefined)delete process.env.GH_TOKEN;else process.env.GH_TOKEN=old}};
const bind=r=>({id:String(r.id),nodeId:r.node_id,name:r.name});
async function main(){
 const mode=process.argv[2];check(process.argv.length===3&&["validate","apply"].includes(mode),"Fixed gateway mode required");
 const trusted=process.env.GH_TOKEN,pem=process.env.AIO_PROVISIONING_PRIVATE_KEY,clientId=process.env.AIO_PROVISIONING_CLIENT_ID;
 delete process.env.AIO_PROVISIONING_PRIVATE_KEY;delete process.env.AIO_PROVISIONING_CLIENT_ID;
 check(trusted,"Missing trusted runner token");
 if(mode==="validate"){
  const g=await workflowExecutionGuard();check(g.allowed,"Execution guard: "+g.reason);
  const x=readGatewayEvent(trusted);
  check(process.env.GITHUB_OUTPUT,"Missing workflow output");
  appendFileSync(process.env.GITHUB_OUTPUT,"approved=true\ndigest="+x.preview.reviewDigest+"\n");
  console.log("GATEWAY APPROVAL VERIFIED "+x.preview.reviewDigest+"; no native writes");return;
 }
 const guardStart=await workflowExecutionGuard();check(guardStart.allowed,"Execution guard: "+guardStart.reason);
 process.env.AIO_EXECUTION_DEADLINE=String(guardStart.deadline);
 const initial=readGatewayEvent(trusted);
 const runtime=runtimeSettings(read("custom/runtime-settings.json"),read("core/config/workspace-modules.json"));
 check(initial.gateway.securityMode===runtime.securityMode&&process.env.AIO_SECURITY_MODE===runtime.securityMode,"Security mode mismatch");
 check(initial.preview.reviewDigest===process.env.AIO_APPROVED_DIGEST,"Approval changed after validation");
 const {target,registry,gateway,actor,preview,attempt,blueprint,master,business,installedVersion}=initial,org=registry.organization,orgId=registry.organizationId,base=preview.binding.baseSha;
 const report=(event,data)=>{appendFileSync("aio-gateway-receipt.jsonl",JSON.stringify({event,data})+"\n");console.log(event+" "+JSON.stringify(data))};
 writeFileSync("aio-gateway-receipt.jsonl",JSON.stringify({event:"APPROVAL",binding:preview.binding,reviewDigest:preview.reviewDigest})+"\n",{flag:"wx"});
 const broker=await createProvisioningBroker({clientId,pem,organizationId:orgId,appId:gateway.appId});
 try{
  const sys=registry.systemRepositories,cfg=sys.config,policy=sys.policy;
  const control=await broker.mint({contents:"read",administration:"read",members:"read",pull_requests:"read",organization_projects:"write"},[cfg,policy]);
  const cfgWrite=await broker.mint({contents:"write"},[cfg]);
  const inventory=await broker.mint({},undefined);
  const live=(endpoint,token=control)=>get(endpoint,token);
  const verifyOwner=()=>{
   const m=live("orgs/"+org+"/memberships/"+encodeURIComponent(actor.login));
   verifyOwnerMembership(m,actor.id,orgId);
   const o=live("orgs/"+org);check(String(o.id)===orgId&&o.login===org&&o.default_repository_permission==="none","Organization access policy missing or changed");return o;
  };
  const checkRepository=(r,b)=>check(r&&String(r.id)===b.id&&r.node_id===b.nodeId&&r.name===b.name&&String(r.owner?.id)===orgId&&r.owner.login===org&&r.private===true&&r.visibility==="private"&&!r.archived&&!r.fork,"Bound private repository identity mismatch");
  const ownerOnly=(r,token)=>using(token,()=>n.ownerOnlyRepository(r.full_name,actor.id));
  const guard=async()=>{await requireWorkflowWrite();verifyOwner();const x=readGatewayEvent(trusted);check(x.preview.reviewDigest===preview.reviewDigest,"Request or configuration changed");check(live("repos/"+target+"/git/ref/heads/"+encodeURIComponent(initial.repository.default_branch)).object.sha===base,"Trusted branch changed");};
  // Apply-time check of the actual environment. If the API cannot establish the policy, stop.
  if(runtime.securityMode==="enhanced"){
   const environment=live("repos/"+target+"/environments/aio-provisioning",trusted),branches=live("repos/"+target+"/environments/aio-provisioning/deployment-branch-policies?per_page=100",trusted);
   check(branches.total_count===1,"Incomplete or broad environment branch policy");verifyProtectedEnvironment(environment,branches.branch_policies,initial.repository.default_branch);
  }
  const owner=verifyOwner(),boot=live("repos/"+target),policyRepo=live("repos/"+org+"/"+policy.name);
  checkRepository(boot,cfg);checkRepository(policyRepo,policy);ownerOnly(boot,control);ownerOnly(policyRepo,control);
  const parent=using(control,()=>n.branchCommit(target,boot));check(parent.sha===base,"Configuration revision changed");
  const av=using(control,()=>n.readBoundJson(policyRepo.full_name,"installed-version.json",n.branchCommit(policyRepo.full_name,policyRepo).sha));
  check(av.version===installedVersion.version&&av.sourceCommit===installedVersion.sourceCommit&&av.organizationId===orgId&&av.repositoryId===policy.id,"System repositories are on different versions");
  const plan=preview.plan,projectList=plan.projects??[{project:plan.project,repository:plan.repository}];
  check(projectList.length>0&&projectList.length<=8,"Invalid business resource batch");
  const liveRepos=()=>using(inventory,()=>n.inventory(org)),liveProjects=()=>using(control,()=>n.orgProjects(org));
  const repos=liveRepos(),projects=liveProjects();check(projects.owner===owner.node_id,"Organization GraphQL identity mismatch");
  for(const x of projectList){check(!projects.all.some(p=>same(p.title,x.project.title)),"Unbound Project title collision");if(x.repository.decision==="CREATE_PRIVATE")check(!repos.some(r=>same(r.name,x.repository.name)),"Unbound repository name collision")}
  const repoTokens=new Map(),tokenFor=async b=>{
   if(!repoTokens.has(b.id))repoTokens.set(b.id,await broker.mint({contents:"write",issues:"write",administration:"read"},[b]));
   return repoTokens.get(b.id)
  };
  const verifiedRepo=async(b,spec)=>{const token=await tokenFor(b),r=live("repos/"+org+"/"+spec.name,token);checkRepository(r,b);ownerOnly(r,token);return {r,token}};
  // Reuse access checks before the irreversible attempt receipt and any resource creation.
  for(const x of projectList.filter(x=>x.repository.decision==="VERIFY_AND_REUSE"))await verifiedRepo(registry.repositories[x.repository.key],x.repository);
  await guard();
  // Per-request attempt reservation is a durable exact-base tag. Never delete it or retry it blindly.
  // A second invocation with this digest receives 422 and stops before business mutations.
  using(cfgWrite,()=>n.api("repos/"+target+"/git/refs","POST",{ref:"refs/tags/"+attempt,sha:base}));
  report("ATTEMPT_RESERVED",{tag:attempt,base});
  const allowedRepos=new Set([target]),allowedProjectIds=new Set(),allowedFieldIds=new Set(),allowedRepoNodes=new Set();
  const deadline=()=>check(Date.now()<Number(process.env.AIO_EXECUTION_DEADLINE),"Execution expired");
  n.setNativeWriteGate((endpoint,method,body)=>{
   // Native adapter also performs read-only GraphQL over POST. Permit fixed internal reads only.
   if(endpoint==="graphql"&&method==="POST"&&typeof body?.query==="string"&&body.query.startsWith("query"))return;
   deadline();
   check(method==="POST"||method==="PATCH","Forbidden mutation method");
   if(endpoint==="orgs/"+org+"/repos"){check(method==="POST"&&body.private===true&&body.auto_init===true&&projectList.some(x=>x.repository.decision==="CREATE_PRIVATE"&&x.repository.name===body.name),"Unplanned repository creation");return}
   if(endpoint==="graphql"){
    check(method==="POST"&&typeof body?.query==="string","Invalid native GraphQL mutation");const input=body.variables?.input??{};
    if(body.query.startsWith("mutation($input:CreateProjectV2Input!){createProjectV2(")){check(input.ownerId===owner.node_id&&projectList.some(x=>x.project.title===input.title),"Unplanned Project creation");return}
    check(["CreateProjectV2Field","UpdateProjectV2Field","LinkProjectV2ToRepository","CreateProjectV2View"].some(t=>body.query.startsWith("mutation($input:"+t+"Input!)")),"Forbidden GraphQL mutation");
    if(input.projectId)check(allowedProjectIds.has(input.projectId),"Unbound Project mutation");
    if(input.fieldId)check(allowedFieldIds.has(input.fieldId),"Unbound field mutation");
    if(input.repositoryId)check(allowedRepoNodes.has(input.repositoryId),"Unbound repository link");return
   }
   check([...allowedRepos].some(r=>endpoint.startsWith("repos/"+r+"/"))&&/\/(git\/trees|git\/commits|git\/refs\/heads\/[^/]+|labels)$/.test(endpoint),"Unplanned native write endpoint");
  });
  const getText=p=>{const f=live("repos/"+target+"/contents/core/"+p+"?ref="+base);check(f.type==="file"&&f.encoding==="base64","Missing installed starter");const text=Buffer.from(f.content,"base64").toString("utf8");check(n.blobSha(text)===f.sha,"Starter integrity mismatch");return text};
  const adapter={guard,receipt:report,
   verifyRepository:async(b,spec)=>{await verifiedRepo(b,spec);allowedRepoNodes.add(b.nodeId);allowedRepos.add(org+"/"+b.name)},
   createRepository:async spec=>{
    await guard();check(!liveRepos().some(r=>same(r.name,spec.name)),"Concurrent repository collision");
    const create=await broker.mint({repository_creation:"write"});
    try{
     const r=using(create,()=>n.api("orgs/"+org+"/repos","POST",{name:spec.name,private:true,auto_init:true,has_issues:true,has_wiki:false,description:"All-in-One Workspace | "+spec.role}));
     const b=bind(r);report("NATIVE_REPOSITORY_RECEIPT",b);checkRepository(r,b);return b
    }finally{await broker.revoke(create)}
   },
   configureRepository:async(b,x,newProduct)=>{
    const {r,token}=await verifiedRepo(b,x.repository),role=blueprint.repositoryRoles.find(z=>z.key===x.repository.role);
    const products=Object.values(registry.products).filter(p=>p.repositoryKeys.includes(b.key));
    const p=newProduct??registry.products[x.project.productKey];if(p&&!products.some(q=>q.key===p.key))products.push({...p,repositoryKeys:[...new Set([...p.repositoryKeys,b.key])]});
    const assets=new Map([...docAssets(x.project),["AIO-ROLE.md",getText("starter/repository-roles/"+role.key+"/README.md")],["AIO-CHECKLISTS.md",getText("starter/checklists.md")]]);
    for(const f of role.forms)assets.set(".github/ISSUE_TEMPLATE/"+f+".yml",getText("starter/issue-forms/"+f+".yml"));
    await guard();using(token,()=>n.installFiles(r.full_name,r,assets));
    const labels=labelsFor(master,{products},role,b.key,business);labels.push({name:"project:"+x.project.key,color:"7057FF",description:"Canonical Project route: "+x.project.key});
    await guard();using(token,()=>n.configureLabels(r.full_name,labels));
   },
   createProject:async spec=>{
    await guard();const now=liveProjects();check(now.owner===owner.node_id&&!now.all.some(p=>same(p.title,spec.title)),"Concurrent Project collision");
    const p=using(control,()=>n.mutation("createProjectV2","CreateProjectV2Input",{ownerId:owner.node_id,title:spec.title},"projectV2{id title number public url}").projectV2);
    report("NATIVE_PROJECT_RECEIPT",{id:p?.id,number:p?.number,title:p?.title});
    check(p?.id&&p.public===false&&p.title===spec.title,"Private Project creation mismatch");allowedProjectIds.add(p.id);return {id:p.id,number:p.number,title:p.title}
   },
   configureProject:async(p,spec,next,newProduct)=>{
    await guard();const r=next.repositories[spec.repositoryKeys[0]],token=await broker.mint({contents:"read",organization_projects:"write"},[cfg,r]);
    try{return using(token,()=>{
     const nativeProject=n.readProject(p.id,owner.node_id),profile={...blueprint.projectProfiles.find(z=>z.key===spec.profile),fieldKeys:spec.fieldKeys},product=newProduct??registry.products[spec.productKey];
     for(const field of nativeProject.fields.nodes)if(field.id)allowedFieldIds.add(field.id);
     const b={...p,fields:n.ensureFields(nativeProject,profile,master,product?[product]:[],owner.node_id,[])};
     next.projects[spec.key]=b;n.configureProjectStructure(spec,profile,blueprint,next,owner.node_id);
     check(n.readProject(p.id,owner.node_id).title===spec.title,"Project title drift");delete next.projects[spec.key];return b
    })}finally{await broker.revoke(token)}
   },
   persist:async next=>{
    await guard();const changes=new Map([["registry/resources.json",pretty(next)]]);
    if(plan.product)changes.set("catalog/products/"+plan.product.key+".json",pretty(next.products[plan.product.key]));
    else if(plan.project.productKey)changes.set("catalog/products/"+plan.project.productKey+".json",pretty(next.products[plan.project.productKey]));
    for(const x of projectList)changes.set("catalog/projects/"+x.project.key+".json",pretty(next.projects[x.project.key]));
    const commit=using(cfgWrite,()=>n.commitFiles(target,boot,parent,changes,"Provision approved AIO request "+preview.reviewDigest));
    check(JSON.stringify(using(control,()=>n.readBoundJson(target,"registry/resources.json",commit)))===JSON.stringify(next),"Registry readback mismatch");return commit
   }
  };
  const result=await executeWorkspacePlan(plan,registry,adapter);report("GATEWAY_VERIFIED",{commit:result.commit,reviewDigest:preview.reviewDigest});
 }finally{n.setNativeWriteGate(null);await broker.close()}
}
main().catch(e=>{console.error("GATEWAY STOPPED: "+String(e.message).replace(/[\r\n]/g," ")+"; inspect attempt tag and native receipts before any recovery");process.exitCode=1});
