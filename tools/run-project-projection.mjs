#!/usr/bin/env node
// Administrator-operated acceptance CLI. No service tokens, no automatic triggers.
// Scope: registered disposable sandbox fixtures only. Preview is the default.
import {spawnSync} from "node:child_process";
import {effectiveProductState,productStatePath} from "./product-state.mjs";
import {createHash} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import {planProjectProjection} from "./project-projection-plan.mjs";
import {projectionDelta,reconcileProjection} from "./project-projection-executor.mjs";
import {auditRules,auditSnapshot} from "./canonical-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const same=(a,b)=>typeof a==="string"&&typeof b==="string"&&a.toLowerCase()===b.toLowerCase();
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
function gh(args,body){
 const r=spawnSync("gh",args,{encoding:"utf8",input:body===undefined?undefined:JSON.stringify(body),timeout:30000,maxBuffer:16*1024*1024,windowsHide:true});
 check(!r.error&&r.status===0,"GitHub request failed or timed out; no automatic retry. Inspect live state before proceeding.");
 const data=JSON.parse(r.stdout);check(!data.errors?.length,"GraphQL request returned errors; inspect live state before proceeding.");return data;
}
const rest=path=>gh(["api","--hostname","github.com","--method","GET",path]);
const gql=(query,variables)=>gh(["api","--hostname","github.com","graphql","--input","-"],{query,variables}).data;
const getJson=(target,path,ref)=>{
 const x=rest("repos/"+target+"/contents/"+path+"?ref="+encodeURIComponent(ref));
 check(x.type==="file"&&x.encoding==="base64"&&typeof x.sha==="string","Config file unavailable");
 return {value:JSON.parse(Buffer.from(x.content,"base64").toString("utf8")),sha:x.sha};
};
const connection=(c)=>{check(Array.isArray(c?.nodes)&&c.pageInfo?.hasNextPage===false&&c.nodes.every(Boolean),"Incomplete native inventory; no mutation");return c.nodes};
const PROJECT_QUERY="query($project:ID!,$issue:ID!){project:node(id:$project){... on ProjectV2{id title public closed viewerCanUpdate owner{... on Organization{id}} repositories(first:100){nodes{id} pageInfo{hasNextPage}} fields(first:100){nodes{... on ProjectV2Field{id name dataType} ... on ProjectV2SingleSelectField{id name dataType options{id name}} ... on ProjectV2IterationField{id name dataType}} pageInfo{hasNextPage}}}} issue:node(id:$issue){... on Issue{id repository{id} projectItems(first:100,includeArchived:true){nodes{id isArchived project{id} content{... on Issue{id}} status:fieldValueByName(name:\"Status\"){... on ProjectV2ItemFieldSingleSelectValue{optionId field{... on ProjectV2SingleSelectField{id}}}} product:fieldValueByName(name:\"Product\"){... on ProjectV2ItemFieldSingleSelectValue{optionId field{... on ProjectV2SingleSelectField{id}}}}} pageInfo{hasNextPage}}}}}";
async function main(){
 check(Number(process.versions.node.split(".")[0])>=20,"Node 20+ required");
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use the existing interactive GitHub CLI login, without token/debug environment overrides.");
 const args=process.argv.slice(2),apply=args.at(-1)==="--apply";if(apply)args.pop();
 check(args.length===6,"Usage: node tools/run-project-projection.mjs ORGANIZATION ORG_ID BOOTSTRAP_ID REPOSITORY_KEY PROJECT_KEY ISSUE_NUMBER [--apply]");
 const [org,orgId,bootstrapId,repoKey,projectKey,issueNumber]=args;
 check(/^[a-z0-9][a-z0-9-]*-sandbox$/i.test(org)&&/^[1-9][0-9]*$/.test(orgId)&&/^[1-9][0-9]*$/.test(bootstrapId)&&/^[1-9][0-9]{0,8}$/.test(issueNumber)&&[repoKey,projectKey].every(k=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(k)),"Sandbox scope or resource key invalid");
 const target=org+"/company-config";
 const verifyRepo=(r,id,name)=>check(String(r.id)===id&&String(r.owner?.id)===orgId&&same(r.owner?.login,org)&&r.name===name&&r.private===true&&r.visibility==="private"&&!r.archived&&!r.fork&&r.permissions?.admin===true,"Repository identity, visibility or owner permission mismatch");
 async function read(){
  const user=rest("user"),membership=rest("user/memberships/orgs/"+org),organization=rest("orgs/"+org);
  check(String(organization.id)===orgId&&same(organization.login,org)&&membership.role==="admin"&&membership.state==="active"&&String(membership.organization?.id)===orgId&&String(membership.user?.id)===String(user.id),"Authenticated organization owner required");
  const boot=rest("repos/"+target);verifyRepo(boot,bootstrapId,"company-config");
  const head=rest("repos/"+target+"/git/ref/heads/"+encodeURIComponent(boot.default_branch)).object.sha;
  const readConfig=p=>getJson(target,p,head);
  const {value:baseRegistry,sha:registrySha}=readConfig("config/deployment/installation-state.json");
  check(baseRegistry.organizationId===orgId&&baseRegistry.bootstrapId===bootstrapId&&baseRegistry.prefix==="aio-poc-"&&/^[a-f0-9]{40}$/.test(baseRegistry.sourceCommit),"Registered sandbox identity mismatch");
  const master=readConfig("config/workspace-template.json").value,blueprint=readConfig("config/company-blueprint.json").value,policy=readConfig("config/business-rules.json").value,baseCompany=readConfig("examples/company.example.json").value;
  const treeSha=rest("repos/"+target+"/git/commits/"+head).tree.sha;
 const gitTree=rest("repos/"+target+"/git/trees/"+treeSha+"?recursive=1");check(!gitTree.truncated,"Incomplete bootstrap tree");
  const overlay=gitTree.tree.some(x=>x.path===productStatePath)?readConfig(productStatePath).value:null;
  const {company,registry}=effectiveProductState(baseCompany,baseRegistry,registrySha,overlay);
  const rb=registry.repositories[repoKey],pb=registry.projects[projectKey],def=company.repositories.find(r=>r.key===repoKey),role=blueprint.repositoryRoles.find(r=>r.key===def?.role);
  check(rb&&pb&&def&&role&&rb.name===registry.prefix+def.name,"Unregistered repository/project");
  const repo=rest("repos/"+org+"/"+rb.name);verifyRepo(repo,rb.id,rb.name);check(repo.node_id===rb.nodeId,"Repository node ID mismatch");
  const issue=rest("repos/"+org+"/"+rb.name+"/issues/"+issueNumber);
  check(!issue.pull_request&&String(issue.number)===issueNumber&&typeof issue.node_id==="string"&&/^\[AIO-AC-[0-9]+\]/.test(issue.title??"")&&/^Synthetic acceptance fixture/.test(issue.body??""),"Only synthetic acceptance issues are supported by this CLI");
  auditSnapshot(issue,auditRules(master,company,role,repoKey,policy));
  const labels=issue.labels.map(l=>l.name).sort();
  const plan=planProjectProjection(master,blueprint,policy,company,registry,{organizationId:orgId,bootstrapId,sourceCommit:registry.sourceCommit,repositoryKey:repoKey,projectKey,repositoryId:rb.id,issue:{id:String(issue.id),nodeId:issue.node_id,repositoryId:rb.id,state:issue.state,labels}});
  const {project,issue:node}=gql(PROJECT_QUERY,{project:pb.id,issue:issue.node_id});
  check(project?.id===pb.id&&project.owner?.id===organization.node_id&&project.title===pb.title&&project.public===false&&project.closed===false&&project.viewerCanUpdate===true,"Native project identity, visibility or write permission mismatch");
  const linked=connection(project.repositories).map(r=>r.id).sort();
  check(JSON.stringify(linked)===JSON.stringify([...pb.repositoryNodeIds].sort())&&linked.includes(rb.nodeId),"Project repository link drift");
  const fields=connection(project.fields);
  for(const [name,want] of [["Status",plan.desiredStatus],["Product",plan.desiredProduct]]){
   const live=fields.filter(f=>f.name===name),registered=pb.fields.filter(f=>f.name===name);
   check(live.length===1&&registered.length===1&&live[0].id===registered[0].id&&live[0].dataType==="SINGLE_SELECT","Native field identity drift");
   if(want)check(live[0].id===want.fieldId&&live[0].options.filter(o=>o.id===want.optionId&&o.name===want.name).length===1,"Native option drift");
  }
  check(node?.id===issue.node_id&&node.repository?.id===rb.nodeId,"Native issue identity mismatch");
  const items=connection(node.projectItems).filter(i=>i.project.id===pb.id);
  check(items.length<=1,"Duplicate Project membership");
  const x=items[0];
  if(x)for(const [name,value] of [["Status",x.status],["Product",x.product]])if(value)check(value.field?.id===fields.find(f=>f.name===name).id&&typeof value.optionId==="string","Item field value identity mismatch");
  const item=x?{id:x.id,projectId:x.project.id,issueNodeId:x.content?.id,archived:x.isArchived,status:x.status?.optionId??null,product:x.product?.optionId??null}:null;
  return {actor:String(user.id),registrySha:registrySha+":"+head,issueVersion:digest([issue.updated_at,issue.title,issue.body,issue.state,labels]),labels,plan,item};
 }
 const preview=await read(),delta=projectionDelta(preview),hash=digest(preview);
 console.log(JSON.stringify({mode:apply?"REVIEW_BEFORE_APPLY":"READ_ONLY_PREVIEW",organization:org,projectId:preview.plan.projectId,issueId:preview.plan.issueId,item:preview.item,delta,planDigest:hash},null,2));
 if(!apply){console.log("PLAN ONLY: no resources changed.");return}
 check(stdin.isTTY,"Interactive confirmation required");
 const phrase="PROJECT "+org+"/"+orgId+" "+hash;
 const rl=createInterface({input:stdin,output:stdout});let answer;
 try{answer=await rl.question("Type "+phrase+" to authorize this synthetic Project projection: ")}finally{rl.close()}
 check(answer===phrase,"Confirmation mismatch");
 const result=await reconcileProjection(preview,{read,
  add:(projectId,contentId)=>{const r=gql("mutation($input:AddProjectV2ItemByIdInput!){addProjectV2ItemById(input:$input){item{id}}}",{input:{projectId,contentId}});check(r.addProjectV2ItemById?.item?.id,"Missing membership receipt")},
  set:(projectId,itemId,fieldId,singleSelectOptionId)=>{const r=gql("mutation($input:UpdateProjectV2ItemFieldValueInput!){updateProjectV2ItemFieldValue(input:$input){projectV2Item{id}}}",{input:{projectId,itemId,fieldId,value:{singleSelectOptionId}}});check(r.updateProjectV2ItemFieldValue?.projectV2Item?.id===itemId,"Missing field receipt")}
 });
 console.log(JSON.stringify(result,null,2));
}
main().catch(e=>{console.error("Stopped: "+e.message+" Inspect live membership/fields before any retry.");process.exitCode=1});
