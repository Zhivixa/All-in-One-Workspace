#!/usr/bin/env node
// Scheduled fixed reconciliation in a trusted administrator-only bootstrap repository.
import {spawnSync} from "node:child_process";
import {requireWorkflowWrite} from "./workflow-execution-guard.mjs";
import {effectiveProductState,productStatePath} from "./product-state.mjs";
import {createHash} from "node:crypto";
import {authorizeAutomaticProjection,synchronizeGrantedIssue,verifyScopedProjectLinks,sourceVersionInput} from "./automatic-project-sync.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
function gh(args,body){
 const r=spawnSync("gh",args,{encoding:"utf8",input:body===undefined?undefined:JSON.stringify(body),timeout:30000,maxBuffer:32*1024*1024});
 check(!r.error&&r.status===0,"GitHub API failed; reconcile before retry");
 const j=JSON.parse(r.stdout);check(!j.errors?.length,"GraphQL errors; reconcile before retry");return j;
}
const rest=path=>gh(["api","--hostname","github.com","--method","GET",path]);
const pages=path=>{const p=gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp",path]);check(Array.isArray(p)&&p.every(Array.isArray),"Incomplete event history");return p.flat()};
const gql=(query,variables)=>gh(["api","--hostname","github.com","graphql","--input","-"],{query,variables}).data;
const getJson=(target,path,ref)=>{const f=rest("repos/"+target+"/contents/"+path+"?ref="+encodeURIComponent(ref));check(f.type==="file"&&f.encoding==="base64"&&typeof f.sha==="string","Missing configuration");return {value:JSON.parse(Buffer.from(f.content,"base64").toString("utf8")),sha:f.sha}};
const connection=c=>{check(Array.isArray(c?.nodes)&&c.pageInfo?.hasNextPage===false&&c.nodes.every(Boolean),"Incomplete native inventory");return c.nodes};
const PROJECT_QUERY="query($project:ID!,$issue:ID!){project:node(id:$project){... on ProjectV2{id title public closed viewerCanUpdate owner{... on Organization{id}} repositories(first:100){nodes{id} pageInfo{hasNextPage}} fields(first:100){nodes{... on ProjectV2Field{id name dataType} ... on ProjectV2SingleSelectField{id name dataType options{id name}} ... on ProjectV2IterationField{id name dataType}} pageInfo{hasNextPage}}}} issue:node(id:$issue){... on Issue{id repository{id} projectItems(first:100,includeArchived:true){nodes{id isArchived project{id} content{... on Issue{id}} status:fieldValueByName(name:\"Status\"){... on ProjectV2ItemFieldSingleSelectValue{optionId field{... on ProjectV2SingleSelectField{id}}}} product:fieldValueByName(name:\"Product\"){... on ProjectV2ItemFieldSingleSelectValue{optionId field{... on ProjectV2SingleSelectField{id}}}}} pageInfo{hasNextPage}}}}}";
async function main(){
 check(process.argv.length===2&&process.env.GITHUB_ACTIONS==="true"&&["schedule","workflow_dispatch"].includes(process.env.GITHUB_EVENT_NAME)&&process.env.GH_TOKEN&&process.env.AIO_SYNC_ENABLED==="true","Trusted scheduled runner only");
 await requireWorkflowWrite({supersede:true});
 const target=process.env.GITHUB_REPOSITORY;
 check(/^[a-z0-9][a-z0-9-]*-sandbox\/company-config$/i.test(target??""),"Sandbox bootstrap repository only");
 const boot=rest("repos/"+target),org=boot.owner.login,orgId=String(boot.owner.id),bootstrapId=String(boot.id);
 check(boot.private===true&&boot.visibility==="private"&&!boot.archived&&!boot.fork&&boot.name==="company-config"&&process.env.GITHUB_REF==="refs/heads/"+boot.default_branch,"Private default branch required");
 const head=()=>rest("repos/"+target+"/git/ref/heads/"+encodeURIComponent(boot.default_branch)).object.sha,commit=head();
 check(commit===process.env.GITHUB_SHA,"Runner source no longer current; stop");
 const cfg=p=>getJson(target,p,commit);
 const {value:config,sha:configSha}=cfg("config/deployment/project-sync.json");
 const {value:baseRegistry,sha:registrySha}=cfg("config/deployment/installation-state.json");
 const master=cfg("config/workspace-template.json").value,blueprint=cfg("config/company-blueprint.json").value,policy=cfg("config/business-rules.json").value,baseCompany=cfg("examples/company.example.json").value;
 const treeSha=rest("repos/"+target+"/git/commits/"+commit).tree.sha;
 const gitTree=rest("repos/"+target+"/git/trees/"+treeSha+"?recursive=1");check(!gitTree.truncated,"Incomplete bootstrap tree");
 const overlay=gitTree.tree.some(x=>x.path===productStatePath)?cfg(productStatePath).value:null;
 const {company,registry}=effectiveProductState(baseCompany,baseRegistry,registrySha,overlay);
 check(config.organization===org&&config.organizationId===orgId&&config.bootstrapId===bootstrapId&&config.enabled===true&&typeof config.apply==="boolean"&&Array.isArray(config.grants)&&config.grants.length>0&&config.grants.length<=20,"Invalid or disabled administrator grant configuration");
 const allowed=[{id:bootstrapId,nodeId:boot.node_id},...config.grants.map(g=>registry.repositories[g.repositoryKey])];
 check(allowed.every(x=>x&&x.id&&x.nodeId),"Invalid registered token scope");
 const expectedTokenIds=[...new Set(allowed.map(x=>x.id))].sort();
 const tokenScope=rest("installation/repositories?per_page=100");
 check(tokenScope.total_count===expectedTokenIds.length&&Array.isArray(tokenScope.repositories)&&tokenScope.repositories.length===expectedTokenIds.length&&JSON.stringify(tokenScope.repositories.map(x=>String(x.id)).sort())===JSON.stringify(expectedTokenIds)&&tokenScope.repositories.every(x=>x.private===true&&String(x.owner.id)===orgId&&allowed.some(y=>y.id===String(x.id)&&y.nodeId===x.node_id)),"Installation token repository scope mismatch");
 const tokenRepositoryNodes=tokenScope.repositories.map(x=>x.node_id);
 const organization={node_id:boot.owner.node_id};
 for(const grant of config.grants){
  const rb=registry.repositories[grant.repositoryKey],pb=registry.projects[grant.projectKey];
  check(rb&&pb&&/^aio-poc-[a-z0-9-]+$/.test(rb.name)&&/^[1-9][0-9]{0,8}$/.test(grant.issueNumber),"Invalid registered grant");
  const dest=org+"/"+rb.name;
  async function read(){
   check(head()===commit,"Trusted configuration changed");
   const repository=rest("repos/"+dest),issue=rest("repos/"+dest+"/issues/"+grant.issueNumber);
   const events=pages("repos/"+dest+"/issues/"+grant.issueNumber+"/events?per_page=100");
   const actors=[issue.user,...events.filter(e=>["labeled","unlabeled","closed","reopened","transferred","renamed","converted_to_discussion"].includes(e.event)).map(e=>e.actor)];
   const permissions=Object.create(null);
   for(const a of actors){const id=String(a?.id);check(grant.actorIds.includes(id)&&/^[a-zA-Z0-9-]+$/.test(a?.login??""),"Unexpected native actor");if(permissions[id])continue;const p=rest("repos/"+dest+"/collaborators/"+encodeURIComponent(a.login)+"/permission");check(String(p.user?.id)===id,"Actor permission identity mismatch");permissions[id]=p.permission;}
   const plan=authorizeAutomaticProjection({config,registry,master,blueprint,policy,company,grant,repository,issue,events,permissions});
   const labels=issue.labels.map(l=>l.name).sort();
  const {project,issue:node}=gql(PROJECT_QUERY,{project:pb.id,issue:issue.node_id});
  check(project?.id===pb.id&&project.owner?.id===organization.node_id&&project.title===pb.title&&project.public===false&&project.closed===false&&project.viewerCanUpdate===true,"Native project identity, visibility or write permission mismatch");
  const linked=connection(project.repositories).map(r=>r.id).sort();
  const visibility=verifyScopedProjectLinks(pb.repositoryNodeIds,linked,tokenRepositoryNodes,rb.nodeId);
  if(!visibility.complete)console.log("Project links: verified token-visible registered links; full link inventory not visible ("+visibility.visible+"/"+visibility.registered+")");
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

   check(head()===commit,"Trusted configuration changed during read");
   return {actor:"approved-installation:"+configSha,registrySha:registrySha+":"+commit,issueVersion:digest(sourceVersionInput(issue,events,permissions)),labels,plan,item};
  }
  const result=await synchronizeGrantedIssue({read,add:async(projectId,contentId)=>{await requireWorkflowWrite({supersede:true});check(head()===commit,"Trusted configuration changed before write");const r=gql("mutation($input:AddProjectV2ItemByIdInput!){addProjectV2ItemById(input:$input){item{id}}}",{input:{projectId,contentId}});check(r.addProjectV2ItemById?.item?.id,"Membership receipt missing")},set:async(projectId,itemId,fieldId,singleSelectOptionId)=>{await requireWorkflowWrite({supersede:true});check(head()===commit,"Trusted configuration changed before write");const r=gql("mutation($input:UpdateProjectV2ItemFieldValueInput!){updateProjectV2ItemFieldValue(input:$input){projectV2Item{id}}}",{input:{projectId,itemId,fieldId,value:{singleSelectOptionId}}});check(r.updateProjectV2ItemFieldValue?.projectV2Item?.id===itemId,"Field receipt missing")}},{apply:config.apply});
  console.log(JSON.stringify({repositoryKey:grant.repositoryKey,...result}));
 }
}
main().catch(e=>{console.error("Automatic projection stopped: "+e.message);process.exitCode=1});
