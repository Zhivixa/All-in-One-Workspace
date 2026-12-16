#!/usr/bin/env node
// Read-only live acceptance. Fixed GraphQL queries and REST reads only; no privilege escalation.
import * as n from "./workspace-native.mjs";
import {docRegistry,renderPublicHub} from "./workspace-document-policy.mjs";
import {verifyInstallationBinding,ownerPilotLock,verifiedVariablePages} from "./workspace-owner-pilot.mjs";
import {runtimeSettings,runnerVariable} from "./workspace-runtime-settings.mjs";
import {resolveAssistantRelease} from "./workspace-assistant-distribution.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},numeric=x=>/^[1-9][0-9]*$/.test(x??""),key=x=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x??""),slug=x=>String(x).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const equalSet=(a,b)=>a.length===b.length&&new Set(a).size===a.length&&a.every(x=>b.includes(x));
const results=[];
function pass(test,detail){results.push({test,result:"VERIFIED",detail});console.log(JSON.stringify(results.at(-1)))}
function getSnapshot(org,orgId,assistantId){
 const target=org+"/aio-workspace-ai-assistant",r=n.api("repos/"+target),head=n.branchCommit(target,r);
 const get=p=>n.readBoundJson(target,p,head.sha),tree=n.treeMap(target,head.tree.sha),receipt=get("installed-version.json"),catalog=get("core/config/workspace-modules.json");
 const manifest=get("core/references/repository-manifest.json");
 const resolved=resolveAssistantRelease({repo:r,expected:{organization:org,organizationId:orgId,repositoryId:assistantId},commit:head.sha,receipt,manifest,catalog,index:manifest.schemaVersion===2?null:get("core/references/skill-index.json"),policy:get("custom/assistant-policy.json"),treePaths:new Set(tree.keys())});
 return {r,head,receipt,catalog,resolved};
}
const ISSUE_QUERY='query($id:ID!){node(id:$id){... on Issue{id repository{id} projectItems(first:100,includeArchived:true){nodes{id isArchived project{id} content{... on Issue{id}} status:fieldValueByName(name:"Status"){... on ProjectV2ItemFieldSingleSelectValue{optionId field{... on ProjectV2SingleSelectField{id}}}} product:fieldValueByName(name:"Product"){... on ProjectV2ItemFieldSingleSelectValue{optionId field{... on ProjectV2SingleSelectField{id}}}}} pageInfo{hasNextPage}}}}}';
function verifyIssue(org,registry,repoKey,number,master,blue,business){
 const r=registry.repositories[repoKey];check(r&&numeric(r.id),"Unregistered issue repository");
 const i=n.api("repos/"+org+"/"+r.name+"/issues/"+number);
 check(!i.pull_request&&i.number===Number(number)&&i.node_id&&i.repository_url?.toLowerCase()===("https://api.github.com/repos/"+org+"/"+r.name).toLowerCase(),"Issue identity mismatch");
 const labels=i.labels.map(l=>l.name),values=p=>labels.filter(l=>l.startsWith(p+":")).map(l=>l.slice(p.length+1)),routes=values("project");
 check(routes.length===1&&Object.hasOwn(registry.projects,routes[0]),"Exactly one registered project route required");
 const p=registry.projects[routes[0]],role=blue.repositoryRoles.find(x=>x.key===r.role),workflow=master.workflows.find(x=>x.key===p.workflow);
 check(p.repositoryKeys.includes(repoKey)&&p.repositoryNodeIds.includes(r.nodeId)&&role?.workflows.includes(p.workflow)&&workflow,"Repository/project/workflow mismatch");
 const stages=values("stage"),types=values("type"),product=values("product"),flows=values("workflow"),stage=workflow.stages.find(x=>slug(x)===stages[0]);
 check(flows.length===1&&flows[0]===p.workflow&&stages.length===1&&stage&&p.statusOptions.includes(stage)&&types.length===1&&business.roleAllowedTypes[r.role]?.some(x=>slug(x)===types[0]),"Canonical labels mismatch");
 check(i.state===(stage===workflow.terminal?"closed":"open"),"Native issue state differs from canonical stage");
 check(p.productKey?product.length===1&&product[0]===p.productKey:product.length===0,"Canonical product mismatch");
 const node=n.gql(ISSUE_QUERY,{id:i.node_id}).node;
 check(node?.id===i.node_id&&node.repository.id===r.nodeId&&!node.projectItems.pageInfo.hasNextPage,"Issue native project inventory incomplete");
 const items=node.projectItems.nodes.filter(x=>x.project.id===p.id);
 check(items.length===1&&!items[0].isArchived&&items[0].content.id===i.node_id,"Canonical Project membership missing or ambiguous");
 const field=(name,value,wanted)=>{const f=p.fields.find(x=>x.name===name&&x.dataType==="SINGLE_SELECT"),option=f?.options.find(x=>x.name===wanted);check(f&&option&&value?.field?.id===f.id&&value.optionId===option.id,"Project "+name+" not aligned with canonical issue")};
 field("Status",items[0].status,stage);
 if(p.productKey)field("Product",items[0].product,registry.products[p.productKey].name);
 pass("REGISTERED_ISSUE_CURRENT_STATE",{repositoryKey:repoKey,number:Number(number),projectKey:routes[0],stage,state:i.state,issueId:String(i.id),note:"Current labels, membership and field values only; actor history, automated transitions and completion evidence require separate live tests."});
}
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use authenticated local GitHub CLI without token/debug overrides");
 const [mode,org,orgId,id,...args]=process.argv.slice(2);
 check(["owner","reader"].includes(mode)&&/^[a-z0-9][a-z0-9-]{0,38}$/i.test(org??"")&&org.toLowerCase()!=="zhivixa"&&numeric(orgId)&&orgId!=="362847975"&&numeric(id),"Usage: node core/tools/run-workspace-acceptance.mjs owner ORGANIZATION ORG_ID CONFIG_ID [--fresh | --issue REPO_KEY NUMBER] OR reader ORGANIZATION ORG_ID ASSISTANT_ID");
 if(mode==="reader"){
  check(!args.length,"Reader verification takes only Assistant identity");
  const actor=n.api("user"),s=getSnapshot(org,orgId,id),p=s.r.permissions;
  check(p?.pull===true&&!p.push&&!p.admin&&!p.maintain&&!p.triage,"Use a distinct read-only user account, not the owner or a writer");
  let denied=false;try{n.api("repos/"+org+"/aio-workspace-config")}catch(e){check(/HTTP 404\b/.test(e.message),"Config denial not proven (API error may be unrelated)");denied=true}
  check(denied,"Reader can access protected config repository");
  check(n.branchCommit(s.r.full_name,s.r).sha===s.head.sha,"Assistant changed during verification");
  pass("INDEPENDENT_READER",{actorId:String(actor.id),assistantId:id,version:s.resolved.version,commit:s.head.sha,protectedConfig:"HTTP 404",note:"Native GitHub read-only scope; not an AI/mobile or cross-organization access test."});return;
 }
 check(!args.length||args.length===1&&args[0]==="--fresh"||args.length===3&&args[0]==="--issue"&&key(args[1])&&numeric(args[2]),"Invalid acceptance option");
 const {actor,org:o}=n.verifyOwner(org,orgId),actorId=String(actor.id),target=org+"/aio-workspace-config",config=n.api("repos/"+target);
 n.verifyPrivateRepo(config,{organization:org,organizationId:orgId},"aio-workspace-config",{id});n.ownerOnlyRepository(target,actorId);
 const head=n.branchCommit(target,config),get=p=>n.readBoundJson(target,p,head.sha),registry=get("registry/resources.json"),installed=get("installed-version.json");
 const assistantId=registry.systemRepositories.assistant.id,s=getSnapshot(org,orgId,assistantId);n.verifyPrivateRepo(s.r,{organization:org,organizationId:orgId},"aio-workspace-ai-assistant",registry.systemRepositories.assistant);n.assistantReadOnlyAudience(s.r.full_name,actorId);
 verifyInstallationBinding({organization:org,organizationId:orgId,configId:id,config,assistant:s.r,registry,installed,av:s.receipt});
 const catalog=get("core/config/workspace-modules.json"),settings=runtimeSettings(get("custom/runtime-settings.json"),catalog);
 check(JSON.stringify(catalog)===JSON.stringify(s.catalog)&&JSON.stringify(settings.modules)===JSON.stringify(s.resolved.local.enabledModules),"Catalog or module publication skew");
 const vars=verifiedVariablePages(JSON.parse(n.gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp","repos/"+target+"/actions/variables?per_page=100"])));
 check(vars.AIO_SECURITY_MODE===settings.securityMode&&vars.AIO_AUTOMATION_RUNNER===runnerVariable(settings.automation)&&vars.AIO_CICD_RUNNER===runnerVariable(settings.cicd)&&["true","false"].includes(vars.AIO_RUNTIME_READY),"Runtime variable readback mismatch");
 pass("SYSTEM_BINDINGS",{organizationId:orgId,configId:id,assistantId,version:installed.version,sourceCommit:installed.sourceCommit,configCommit:head.sha,assistantCommit:s.head.sha,enabledModules:settings.modules,runtimeReady:vars.AIO_RUNTIME_READY==="true"});
 const repos=Object.entries(registry.repositories),projects=Object.entries(registry.projects),products=Object.entries(registry.products);
 const docs=docRegistry(registry),docIds=[];
 if(docs.internal){const r=n.api("repos/"+org+"/"+docs.internal.name);n.verifyPrivateRepo(r,{organization:org,organizationId:orgId},"document-center",docs.internal);check(r.node_id===docs.internal.nodeId&&!r.has_wiki,"Internal Document Center mismatch");docIds.push(docs.internal.id)}
 for(const b of [docs.publicHub,...Object.values(docs.publicGuides)].filter(Boolean)){const r=n.api("repos/"+org+"/"+b.name);check(String(r.id)===b.id&&r.node_id===b.nodeId&&String(r.owner?.id)===orgId&&r.visibility==="public"&&r.private===false&&!r.archived&&!r.fork,"Public help binding mismatch");docIds.push(b.id)}
 if(docs.publicHub){const r=n.api("repos/"+org+"/"+docs.publicHub.name),h=n.branchCommit(r.full_name,r);check(n.treeMap(r.full_name,h.tree.sha).get("README.md")===n.blobSha(renderPublicHub(org,docs.publicGuides)),"Public help index drift")}
 pass("DOCUMENT_BINDINGS",{internal:!!docs.internal,publicHub:!!docs.publicHub,preparedOrPublishedGuides:Object.keys(docs.publicGuides).length});

 const lockRefs=n.api("repos/"+target+"/git/matching-refs/tags/"+ownerPilotLock);check(Array.isArray(lockRefs)&&!lockRefs.some(x=>x.ref==="refs/tags/"+ownerPilotLock),"Unreconciled owner-pilot lock; inspect journal before retry");
 if(args[0]==="--fresh"){
  check(!repos.length&&!projects.length&&!products.length&&!Object.keys(registry.teams).length,"Fresh registry is not empty");
  if(/-sandbox$/i.test(org)){const inventory=n.inventory(org),nativeProjects=n.orgProjects(org);check(inventory.length===2+docIds.length&&inventory.every(x=>[id,assistantId,...docIds].includes(String(x.id)))&&nativeProjects.owner===o.node_id&&nativeProjects.all.length===0&&n.listRest("orgs/"+org+"/teams").length===0,"Disposable Sandbox has extra native repositories, Projects or teams; do not delete automatically")}
  pass("FRESH_REGISTRY",{repositories:0,projects:0,products:0,teams:0,documentRepositories:docIds.length,note:"Unrelated non-Sandbox resources are intentionally not examined or modified."});
 }
 for(const [k,b] of repos){const r=n.api("repos/"+org+"/"+b.name);n.verifyPrivateRepo(r,{organization:org,organizationId:orgId},b.name,b);check(r.node_id===b.nodeId&&b.key===k,"Registered repository drift")}
 for(const [k,p] of projects){
  const r=n.readProject(p.id,o.node_id),structure=n.projectStructure(p.id,o.node_id);
  check(r.title===p.title&&equalSet(structure.repositories.nodes.map(x=>x.id),p.repositoryNodeIds)&&p.repositoryKeys.every(k=>registry.repositories[k]&&p.repositoryNodeIds.includes(registry.repositories[k].nodeId)),"Registered Project drift: "+k);
  for(const f of p.fields){const live=r.fields.nodes.find(x=>x.id===f.id&&x.name===f.name&&x.dataType===f.dataType);check(live&&JSON.stringify((live.options??[]).map(x=>({id:x.id,name:x.name})))===JSON.stringify(f.options??[]),"Registered field drift: "+f.name)}
  for(const v of p.views)check(structure.views.nodes.some(x=>x.id===v.id&&x.name===v.name&&x.layout===v.layout),"Registered view drift: "+v.name);
 }
 for(const [k,p] of products)check(p.status==="active"&&p.projectKeys.every(x=>registry.projects[x]?.productKey===k)&&p.repositoryKeys.every(x=>Object.hasOwn(registry.repositories,x)),"Product association drift: "+k);
 pass("REGISTERED_NATIVE_RESOURCES",{repositories:repos.length,projects:projects.length,products:products.length,note:"Verified identity, links, fields, named view layouts and associations, not view filters or role grants."});
 if(args[0]==="--issue")verifyIssue(org,registry,args[1],args[2],get("core/config/workspace-template.json"),get("core/config/company-blueprint.json"),get("core/config/business-rules.json"));
 check(n.branchCommit(target,config).sha===head.sha&&n.branchCommit(s.r.full_name,s.r).sha===s.head.sha,"System revision changed during acceptance");
 console.log("READ-ONLY ACCEPTANCE VERIFIED FOR CHECKED SCOPE; no writes or production certification.");
}
main().catch(e=>{console.error("ACCEPTANCE STOPPED: "+e.message);process.exitCode=1});
