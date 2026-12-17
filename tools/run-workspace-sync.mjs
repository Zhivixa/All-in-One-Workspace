#!/usr/bin/env node
// Generation 2 owner-approved forward-only Project projection. Bounded scope; no arbitrary input relay.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {requireWorkflowWrite} from "./workflow-execution-guard.mjs";
import {syncScope,canonicalRoute} from "./workspace-sync-policy.mjs";
import {reconcileProjection} from "./project-projection-executor.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
function gh(args,body){
 const r=spawnSync("gh",args,{encoding:"utf8",input:body===undefined?undefined:JSON.stringify(body),timeout:30000,maxBuffer:16*1024*1024});
 check(!r.error&&r.status===0,"GitHub API failed; inspect actual state before repeating");const j=JSON.parse(r.stdout);check(!j.errors?.length,"GraphQL operation failed");return j;
}
const rest=p=>gh(["api","--hostname","github.com","--method","GET",p]);
const pages=p=>{const r=gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp",p]);check(Array.isArray(r)&&r.every(Array.isArray),"Incomplete inventory");return r.flat()};
const gql=(query,variables)=>gh(["api","--hostname","github.com","graphql","--input","-"],{query,variables}).data;
const connection=c=>{check(Array.isArray(c?.nodes)&&c.pageInfo?.hasNextPage===false&&c.nodes.every(Boolean),"Incomplete Project inventory");return c.nodes};
const sorted=x=>[...x].sort(),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const PROJECT_QUERY="query($project:ID!,$issue:ID!){project:node(id:$project){... on ProjectV2{id title public closed viewerCanUpdate owner{... on Organization{id}} repositories(first:100){nodes{id} pageInfo{hasNextPage}} fields(first:100){nodes{... on ProjectV2Field{id name dataType} ... on ProjectV2SingleSelectField{id name dataType options{id name}} ... on ProjectV2IterationField{id name dataType}} pageInfo{hasNextPage}}}} issue:node(id:$issue){... on Issue{id repository{id} projectItems(first:100,includeArchived:true){nodes{id isArchived project{id} content{... on Issue{id}} status:fieldValueByName(name:\"Status\"){... on ProjectV2ItemFieldSingleSelectValue{optionId field{... on ProjectV2SingleSelectField{id}}}} product:fieldValueByName(name:\"Product\"){... on ProjectV2ItemFieldSingleSelectValue{optionId field{... on ProjectV2SingleSelectField{id}}}}} pageInfo{hasNextPage}}}}}";
async function main(){
 check(process.argv.length===2&&process.env.GITHUB_ACTIONS==="true"&&["schedule","workflow_dispatch"].includes(process.env.GITHUB_EVENT_NAME)&&process.env.GH_TOKEN&&process.env.AIO_WORKSPACE_SYNC_ENABLED==="true","Trusted activated workflow only");
 await requireWorkflowWrite({supersede:true});
 const target=process.env.GITHUB_REPOSITORY;check(/^[a-z0-9][a-z0-9-]*-sandbox\/aio-workspace-config$/i.test(target??""),"Candidate limited to approved disposable sandbox");
 const boot=rest("repos/"+target),org=boot.owner.login,orgId=String(boot.owner.id);
 check(boot.private===true&&boot.visibility==="private"&&!boot.archived&&!boot.fork&&boot.name==="aio-workspace-config"&&process.env.GITHUB_REF==="refs/heads/"+boot.default_branch&&String(boot.id)===process.env.GITHUB_REPOSITORY_ID,"Private default-branch configuration identity mismatch");
 const head=()=>rest("repos/"+target+"/git/ref/heads/"+encodeURIComponent(boot.default_branch)).object.sha,commit=head();check(commit===process.env.GITHUB_SHA,"Current configuration changed");
 const get=p=>{const f=rest("repos/"+target+"/contents/"+p+"?ref="+commit);check(f.type==="file"&&f.encoding==="base64","Missing configuration");return JSON.parse(Buffer.from(f.content,"base64").toString("utf8"))};
 const registry=get("registry/resources.json"),policy=get("registry/sync-policy.json"),master=get("core/config/workspace-template.json"),blue=get("core/config/company-blueprint.json"),business=get("core/config/business-rules.json");
 check(Object.keys(registry.systemRepositories).length===1&&get("installed-version.json").layout==="single-config"&&registry.organization===org&&registry.organizationId===orgId&&registry.systemRepositories.config.id===String(boot.id)&&registry.systemRepositories.config.nodeId===boot.node_id,"Registry identity mismatch");
 const expected=syncScope(registry,policy),actual=rest("installation/repositories?per_page=100");
 check(actual.total_count===expected.length&&Array.isArray(actual.repositories)&&actual.repositories.length===expected.length&&expected.every(r=>actual.repositories.some(a=>String(a.id)===r.id&&a.node_id===r.nodeId&&a.name===r.name&&a.private===true&&String(a.owner.id)===orgId)),"Scoped token does not match registry");
 const guard=async()=>{await requireWorkflowWrite({supersede:true});check(head()===commit,"Configuration changed before write")};
 let total=0,updated=0;
 // Complete bounded inventory before writing, so an oversized inventory never partially processes a batch.
 const work=[];
 for(const [key,rb] of Object.entries(registry.repositories)){
  const dest=org+"/"+rb.name,r=rest("repos/"+dest);
  check(String(r.id)===rb.id&&r.node_id===rb.nodeId&&r.private===true&&String(r.owner.id)===orgId,"Repository identity drift");
  const issues=pages("repos/"+dest+"/issues?state=all&per_page=100").filter(i=>!i.pull_request&&i.labels?.some(l=>l.name.startsWith("project:")));
  check(issues.length<=100,"Owner must partition oversized issue inventory");
  for(const i of issues)work.push({key,rb,dest,number:i.number,id:String(i.id)});
  check(work.length<=100,"Candidate batch limit exceeded");
 }
 for(const w of work){
  const {key,rb,dest,number}=w;
  const read=async()=>{
   check(head()===commit,"Configuration changed");
   const i=rest("repos/"+dest+"/issues/"+number);
   check(!i.pull_request&&String(i.id)===w.id,"Issue identity changed");
   const events=pages("repos/"+dest+"/issues/"+number+"/events?per_page=100");
   check(events.length<=1000,"Issue history exceeds reviewed candidate bound");
   const a=[i.user,...events.filter(e=>["labeled","unlabeled","closed","reopened","transferred","renamed","converted_to_discussion"].includes(e.event)).map(e=>e.actor)],actors=[];
   for(const actor of a){
    const id=String(actor?.id);check(policy.actorIds.includes(id)&&/^[a-zA-Z0-9-]+$/.test(actor?.login??""),"Unapproved native actor; no privileged write");
    if(actors.some(x=>x.id===id))continue;
    const p=rest("repos/"+dest+"/collaborators/"+encodeURIComponent(actor.login)+"/permission");
    check(String(p.user?.id)===id,"Native actor identity mismatch");actors.push({id,permission:p.permission});
   }
   const labels=i.labels.map(l=>l.name).sort(),plan=canonicalRoute(registry,master,blue,business,key,{id:w.id,nodeId:i.node_id,repositoryId:rb.id,labels,state:i.state},actors,policy);
   check(plan,"Issue route removed during reconciliation");
   const p=Object.values(registry.projects).find(p=>p.id===plan.projectId);
   const {project,issue:node}=gql(PROJECT_QUERY,{project:plan.projectId,issue:i.node_id});
   check(project?.id===p.id&&project.owner?.id===boot.owner.node_id&&project.title===p.title&&project.public===false&&project.closed===false&&project.viewerCanUpdate===true,"Project identity/privacy/write access mismatch");
   check(eq(sorted(connection(project.repositories).map(r=>r.id)),sorted(p.repositoryNodeIds)),"Registered Project repository links drift");
   const fields=connection(project.fields);
   for(const [name,want] of [["Status",plan.desiredStatus],["Product",plan.desiredProduct]]){
    if(!want)continue;const f=fields.filter(f=>f.name===name);
    check(f.length===1&&f[0].id===want.fieldId&&f[0].dataType==="SINGLE_SELECT"&&f[0].options.some(o=>o.id===want.optionId&&o.name===want.name),"Native Project field/option drift");
   }
   check(node?.id===i.node_id&&node.repository?.id===rb.nodeId,"Native issue identity drift");
   const all=connection(node.projectItems),registeredIds=new Set(Object.values(registry.projects).map(p=>p.id));
   check(!all.some(x=>registeredIds.has(x.project.id)&&x.project.id!==p.id),"Issue already belongs to another managed Project; manual reassociation required");
   const matches=all.filter(x=>x.project.id===p.id);check(matches.length<=1,"Duplicate Project membership");
   const x=matches[0];
   if(x){for(const [name,value,want] of [["Status",x.status,plan.desiredStatus],["Product",x.product,plan.desiredProduct]])if(value)check(want&&value.field?.id===want.fieldId&&typeof value.optionId==="string","Native item field identity mismatch: "+name)}
   const item=x?{id:x.id,projectId:x.project.id,issueNodeId:x.content?.id,archived:x.isArchived,status:x.status?.optionId??null,product:x.product?.optionId??null}:null;
   return {actor:"approved:"+policy.actorIds.join(","),registrySha:commit,issueVersion:digest({id:w.id,updated:i.updated_at,state:i.state,labels,actors,events:events.filter(e=>!["added_to_project_v2","project_v2_item_status_changed","project_v2_item_field_changed"].includes(e.event)).map(e=>({id:e.id,event:e.event,actor:e.actor?.id}))}),labels,plan,item};
  };
  const result=await reconcileProjection(await read(),{read,add:async(projectId,contentId)=>{await guard();const r=gql("mutation($input:AddProjectV2ItemByIdInput!){addProjectV2ItemById(input:$input){item{id}}}",{input:{projectId,contentId}});check(r.addProjectV2ItemById?.item?.id,"Membership receipt missing")},set:async(projectId,itemId,fieldId,singleSelectOptionId)=>{await guard();const r=gql("mutation($input:UpdateProjectV2ItemFieldValueInput!){updateProjectV2ItemFieldValue(input:$input){projectV2Item{id}}}",{input:{projectId,itemId,fieldId,value:{singleSelectOptionId}}});check(r.updateProjectV2ItemFieldValue?.projectV2Item?.id===itemId,"Field receipt mismatch")}});
  total++;updated+=result.changes.length;console.log(JSON.stringify({repositoryKey:key,issueId:w.id,...result}));
 }
 console.log(JSON.stringify({status:"VERIFIED",issues:total,changes:updated}));
}
main().catch(e=>{console.error("SYNC STOPPED: "+e.message);process.exitCode=1});
