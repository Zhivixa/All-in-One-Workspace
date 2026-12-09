// Bind explicit reuse selections to an installation receipt without claiming live authorization.
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
export function bindProductPlan(plan,company,registry,target){
 check(plan.mode==="OFFLINE_PRODUCT_PLAN_ONLY"&&plan.canApply===false,"Expected offline product plan");
 check(registry.schemaVersion===1&&typeof target.organizationId==="string"&&target.organizationId===registry.organizationId&&target.bootstrapId===registry.bootstrapId&&target.sourceCommit===registry.sourceCommit&&target.prefix===registry.prefix,"Installation identity mismatch");
 const bindings=[],pending=[];
 for(const op of plan.operations){
  if(op.decision!=="VERIFY_EXISTING_RESOURCE"){pending.push(op);continue}
  const repo=op.kind==="repository";check(repo||op.kind==="project","Unexpected resource kind");
  const defs=repo?company.repositories:company.projects,def=defs.find(x=>x.key===op.key);
  const b=(repo?registry.repositories:registry.projects)[op.key];
  check(def&&b&&typeof b.id==="string"&&b.id.length>0,"Missing native receipt: "+op.key);
  if(repo)check(def.role===op.definition&&b.role===def.role&&b.name===registry.prefix+def.name&&typeof b.nodeId==="string"&&b.nodeId.length>0,"Repository receipt drift: "+op.key);
  else check(def.profile===op.definition&&b.title===registry.prefix+def.title,"Project receipt drift: "+op.key);
  bindings.push({...op,nativeId:b.id,...(repo?{nodeId:b.nodeId,name:b.name}:{title:b.title}),verification:"REGISTRY_ONLY"});
  if(!repo){
   const fields=(b.fields??[]).filter(f=>f.name==="Product");
   check(fields.length===1&&fields[0].dataType==="SINGLE_SELECT"&&Array.isArray(fields[0].options),"Project Product field receipt missing or ambiguous");
   if(!fields[0].options.some(o=>o.name===plan.record.name))pending.push({decision:"REVIEW_PRODUCT_OPTION",projectKey:op.key,fieldId:fields[0].id,requestedName:plan.record.name,retainExistingOptions:true});
  }
 }
 for(const component of Object.keys(plan.record.components).filter(k=>plan.record.components[k])){
  const repos=bindings.filter(x=>x.kind==="repository"&&x.components.includes(component));
  const projects=bindings.filter(x=>x.kind==="project"&&x.components.includes(component));
  for(const p of projects)for(const r of repos){
   const links=registry.projects[p.key].repositoryNodeIds;
   check(Array.isArray(links),"Project link receipt missing");
   if(!links.includes(r.nodeId))pending.push({decision:"REVIEW_PROJECT_LINK",projectKey:p.key,repositoryKey:r.key,restricted:r.restricted});
  }
 }
 return {mode:"REGISTRY_BOUND_PRODUCT_PLAN_ONLY",canApply:false,organizationId:target.organizationId,record:plan.record,bindings,pending,notes:["Registry receipt is not live verification or permission grant.","Re-read current native resources, actor authorization, project visibility and all existing option IDs before any mutation.","No automatic changes to project option lists, links, permissions or data."]};
}
