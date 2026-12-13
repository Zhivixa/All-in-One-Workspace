// Resolve explicit reuse or dedicated resources through the existing universal planner.
import {planProduct} from "./product-planner.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const key=x=>typeof x==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
const clone=x=>structuredClone(x);
export function buildProductDelta(template,blueprint,company,records,request){
 check(key(request.key)&&request.key.startsWith("aio-ac-")&&request.key.length<=50,"Use an isolated acceptance product key (aio-ac-...)");
 const existing=records[request.key]??null;
 check(!existing||existing.status==="active","Existing product not verified active");
 const effective=clone(company), mappings=clone(request.resources??{}), createdRepos=[],createdProjects=[];
 const selected={...(existing?.components??template.typeDefaults[request.type]),...(request.components??{})};
 const oldMappings=existing?.resources??{};
 // Explicit switches remain authoritative; default missing resources are dedicated, never adopted by name.
 for(const c of template.components.filter(c=>selected[c.key]===true)){
  const m=mappings[c.key]??(mappings[c.key]={});
  for(const [field,defs,kind] of [["repositories",c.repositoryRoles,"role"],["projects",c.projectProfiles,"profile"]]){
   const x=m[field]??(m[field]={});
   for(const def of defs){
    const id=x[def]??oldMappings[c.key]?.[field]?.[def]??request.key+"-"+def;
    check(key(id),"Invalid resource key");
    const list=effective[field],found=list.find(r=>r.key===id);
    if(!found){
     check(id===request.key+"-"+def,"Unbound custom resource key: "+id);
     if(field==="repositories"){const r={key:id,name:id,role:def};list.push(r);createdRepos.push(r)}
     else{const p={key:id,title:id,profile:def,repositoryKeys:[]};list.push(p);createdProjects.push(p)}
    }else check(found[kind]===def,"Resource role/profile mismatch");
    x[def]=id;
   }
  }
 }
 const normalized={...request,resources:mappings};
 const planned=planProduct(template,blueprint,effective,normalized,existing);
 check(planned.unresolved===0,"Unresolved product components");
 // Keep original mappings for disabled components; do not detach or delete resources.
 const resources={...oldMappings,...mappings},record={...planned.record,resources,status:"active"};
 for(const c of template.components.filter(x=>record.components[x.key])){
  const m=resources[c.key],rs=Object.values(m.repositories??{}),ps=Object.values(m.projects??{});
  for(const pk of ps){
   const p=effective.projects.find(x=>x.key===pk);
   for(const rk of rs){
    const r=effective.repositories.find(x=>x.key===rk);
    check((r.role==="customer-support")===(p.profile==="support"),"Restricted support boundary");
    if(!p.repositoryKeys.includes(rk)){
     check(createdProjects.some(x=>x.key===pk),"Existing Project lacks an approved repository link; choose a dedicated Project");
     check(createdRepos.some(x=>x.key===rk),"Cannot implicitly expose an existing repository in a new Project");
     p.repositoryKeys.push(rk);
    }
   }
  }
 }
 if(existing)effective.products=effective.products.map(p=>p.key===record.key?record:p);
 else effective.products.push(record);
 return {record,company:effective,createdRepos,createdProjects,bindings:planned.operations.filter(x=>x.decision==="VERIFY_EXISTING_RESOURCE"),retained:planned.operations.filter(x=>x.decision==="REVIEW_DETACHMENT")};
}
export function productOptions(existing,oldName,newName){
 check(Array.isArray(existing)&&new Set(existing.map(x=>x.id)).size===existing.length&&existing.every(x=>typeof x.id==="string"&&typeof x.name==="string"&&typeof x.color==="string"&&typeof x.description==="string"),"Invalid native options");
 const result=existing.map(x=>({id:x.id,name:x.name,color:x.color,description:x.description}));
 const old=oldName?result.filter(x=>x.name===oldName):[],same=result.filter(x=>x.name.toLowerCase()===newName.toLowerCase());
 check(old.length<=1&&same.length<=1,"Ambiguous product option");
 if(old.length){check(!same.length||same[0].id===old[0].id,"Product name collision");old[0].name=newName;return result}
 check(!same.length,"Unbound existing Product option; no automatic adoption");
 return [...result,{name:newName,color:"GRAY",description:"AIO "+newName}];
}
export function verifyProductOptions(before,desired,after){
 check(after.length===desired.length&&desired.every((x,i)=>{const a=after[i];return a.name===x.name&&a.color===x.color&&a.description===x.description&&typeof a.id==="string"&&(!x.id||a.id===x.id)})&&before.every(x=>after.some(y=>y.id===x.id)),"Existing Product option identity/metadata changed");
 return true;
}
