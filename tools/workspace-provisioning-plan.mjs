import {businessKey,scopedProjectKey} from "./workspace-business-setup.mjs";
// Pure project and product creation planning. No native writes or credential access.
const check=(v,m)=>{if(!v)throw Error(m)};
const key=x=>typeof x==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x)&&x.length<=80;
const same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
export function emptyRegistry(organization,organizationId,systemRepositories){
 check(typeof organization==="string"&&/^[1-9][0-9]*$/.test(organizationId),"Invalid organization identity");
 check(systemRepositories&&Object.keys(systemRepositories).length===1&&["config"].every(k=>/^[1-9][0-9]*$/.test(systemRepositories[k]?.id)&&typeof systemRepositories[k]?.name==="string"),"System repository receipts required");
 return {schemaVersion:2,organization,organizationId,systemRepositories:structuredClone(systemRepositories),repositories:{},projects:{},products:{},teams:{}};
}
function validate(registry,definitions){
 check(registry.schemaVersion===2&&["repositories","projects","products","teams"].every(k=>obj(registry[k]))&&definitions.schemaVersion===1,"Registry or template schema mismatch");
}
function planOne(definitions,blueprint,master,registry,request,plannedRepos){
 validate(registry,definitions);
 check(obj(request)&&Object.keys(request).every(k=>["key","name","template","productKey","commonProjectKey"].includes(k)),"Only project identity, template and product are accepted; repository allocation is automatic");
 check(key(request.key)&&request.key.length<=42&&typeof request.name==="string"&&request.name.trim().length>0&&request.name.trim().length<=100,"Invalid project identity");
 check(!Object.hasOwn(registry.projects,request.key)&&!Object.values(registry.projects).some(p=>same(p.title,request.name.trim())),"Existing project; do not adopt or duplicate");
 check(!request.productKey||key(request.productKey),"Invalid product key");
 const t=definitions.projectTemplates.find(t=>t.key===request.template);
 check(t&&["dedicated","shared"].includes(t.allocation),"Unknown project template");
 const profile=blueprint.projectProfiles.find(x=>x.key===t.profile),role=blueprint.repositoryRoles.find(x=>x.key===t.role);
 check(profile&&role&&role.workflows.includes(profile.workflow)&&master.workflows.some(x=>x.key===profile.workflow),"Template workflow/role mismatch");
 check(t.key!=="shared-component"||(!request.productKey&&!request.commonProjectKey),"Common component is an organization-level business project");
 const common=request.commonProjectKey?registry.projects[request.commonProjectKey]:null;
 check(!request.commonProjectKey||(key(request.commonProjectKey)&&request.productKey&&t.key==="software-development"&&common?.template==="shared-component"&&common.repositoryKeys?.length===1),"Reuse requires a registered common software business project and a product software project");
 const commonRepo=common&&registry.repositories[common.repositoryKeys[0]];
 check(!common||commonRepo?.allocation==="shared","Missing shared component receipt");
 const allocation=common||t.key==="shared-component"?"shared":"dedicated";
 const projectSlug=businessKey(request.name.includes(" — ")?request.name.split(" — ").at(-1):request.name);
 const prefix=request.productKey??(allocation==="shared"?"shared":"general");
 const repoKey=commonRepo?.key??(prefix+"-"+businessKey(projectSlug,80-prefix.length-1));
 check(key(repoKey)&&!repoKey.startsWith("aio-workspace-")&&!["company-config","document-center","public-help","aio-workspace-config","aio-workspace-policy"].includes(repoKey),"Reserved or invalid repository key");
 const accessSignature=JSON.stringify(Object.entries(role.access).sort());
 const found=Object.hasOwn(registry.repositories,repoKey)?registry.repositories[repoKey]:plannedRepos.get(repoKey);
 const spec={key:repoKey,name:repoKey,role:t.role,allocation,accessBoundary:t.accessBoundary,accessSignature,visibility:"private"};
 let repository;
 if(found){
  check(common&&allocation==="shared"&&found.allocation==="shared"&&found.role===t.role&&found.accessBoundary===t.accessBoundary&&found.accessSignature===accessSignature&&found.visibility==="private"&&found.name===repoKey,"Repository policy collision; stop instead of broadening access");
  if(Object.hasOwn(registry.repositories,repoKey)){
   check(/^[1-9][0-9]*$/.test(found.id)&&typeof found.nodeId==="string"&&found.nodeId,"Unverified shared repository receipt");
   repository={...spec,decision:"VERIFY_AND_REUSE",id:found.id,nodeId:found.nodeId,requiresLiveAccessVerification:true};
  }else repository={...spec,decision:"REUSE_PLANNED"};
 }else{
  check(!Object.values(registry.repositories).some(r=>same(r.name,repoKey)),"Repository name collision; no adoption");
  plannedRepos.set(repoKey,spec);repository={...spec,decision:"CREATE_PRIVATE"};
 }
 return {project:{key:request.key,title:request.name.trim(),template:t.key,profile:t.profile,workflow:profile.workflow,productKey:request.productKey??null,...(common?{commonProjectKey:request.commonProjectKey}:{}),repositoryKeys:[repoKey],statusOptions:profile.statusOptions,fieldKeys:profile.fieldKeys.filter(k=>k!=="product"||request.productKey),views:profile.views},repository,permissions:{...role.access},requiresLiveAuthorization:true};
}
export function planProject(definitions,blueprint,master,registry,request){
 if(request.productKey)check(Object.hasOwn(registry.products,request.productKey),"Product must already be registered");
 return {schemaVersion:1,mode:"PLAN_ONLY",...planOne(definitions,blueprint,master,registry,request,new Map()),canApply:false};
}
export function planNewProduct(definitions,productTemplate,blueprint,master,registry,request){
 validate(registry,definitions);
 check(obj(request)&&Object.keys(request).every(k=>["key","name","type","components","projectNames"].includes(k)),"Only product identity, type, switches and project names are accepted");
 check(key(request.key)&&request.key.length<=42&&!["general","shared","constructor","prototype"].includes(request.key)&&typeof request.name==="string"&&request.name.trim()&&request.name.trim().length<=100&&productTemplate.productTypes.includes(request.type),"Invalid product identity");
 check(!Object.hasOwn(registry.products,request.key)&&!Object.values(registry.products).some(p=>same(p.name,request.name.trim())),"Existing product; use reviewed edit path");
 const switches={...productTemplate.typeDefaults[request.type],...request.components};
 check(Object.keys(switches).length===productTemplate.components.length&&productTemplate.components.every(c=>typeof switches[c.key]==="boolean"),"Invalid component switches");
 check(!request.projectNames||obj(request.projectNames)&&Object.keys(request.projectNames).every(k=>switches[k]===true),"Invalid project names");
 const p=new Map(),seen=new Set(),projects=[],projectKeys=new Set();
 for(const c of productTemplate.components.filter(c=>switches[c.key])){
  const template=definitions.productComponents[c.key],title=request.projectNames?.[c.key]??request.name.trim()+" — "+c.name;
  check(typeof title==="string"&&!seen.has(title.toLowerCase()),"Duplicate project title");seen.add(title.toLowerCase());
  const projectKey=scopedProjectKey(request.key,title.split(" — ").at(-1));check(!projectKeys.has(projectKey),"Duplicate derived project identity");projectKeys.add(projectKey);
  projects.push(planOne(definitions,blueprint,master,registry,{key:projectKey,name:title,template,productKey:request.key},p));
 }
 return {schemaVersion:1,mode:"PLAN_ONLY",canApply:false,product:{key:request.key,name:request.name.trim(),type:request.type,components:switches,projectKeys:projects.map(p=>p.project.key),repositoryKeys:[...new Set(projects.flatMap(p=>p.project.repositoryKeys))]},projects,repositories:[...p.values()],requiresLiveAuthorization:true};
}

// Pure preflight for the complete initial business selection, before any native writes.
export function previewInitialRequests(definitions,productTemplate,blueprint,master,requests){
 check(Array.isArray(requests)&&requests.length<=400,"Invalid initial business selection");
 const registry={schemaVersion:2,repositories:{},projects:{},products:{},teams:{}},results=[];
 for(const r of requests){
  check(r?.kind==="product"||r?.kind==="project","Unsupported initial business request");
  const plan=r.kind==="product"?planNewProduct(definitions,productTemplate,blueprint,master,registry,r.request):planProject(definitions,blueprint,master,registry,r.request);
  const projects=plan.projects??[{project:plan.project,repository:plan.repository}];
  check(projects.length>0,"Initial product must have a project");
  for(const x of projects){check(x.repository.decision==="CREATE_PRIVATE","Initial setup cannot adopt or reuse a repository");registry.repositories[x.repository.key]=x.repository;registry.projects[x.project.key]=x.project}
  if(plan.product)registry.products[plan.product.key]=plan.product;
  results.push({product:plan.product?.name??null,projects:projects.map(x=>({title:x.project.title,repository:x.repository.name}))});
 }
 return results;
}
