// Pure product lifecycle planning. No credentials, network calls or mutations.
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const clone=x=>JSON.parse(JSON.stringify(x));
const key=x=>typeof x==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
function index(items,label){
 check(Array.isArray(items),label+" must be an array");
 const m=new Map();for(const x of items){check(key(x.key)&&!m.has(x.key),"Invalid or duplicate "+label+" key");m.set(x.key,x)}return m;
}
function switches(template,values,base){
 check(values&&typeof values==="object"&&!Array.isArray(values),"Invalid component switches");
 const allowed=index(template.components,"component");
 for(const [k,v] of Object.entries(values))check(allowed.has(k)&&typeof v==="boolean","Unknown or invalid switch: "+k);
 const out={...base,...values};
 check(Object.keys(out).length===allowed.size&&[...allowed.keys()].every(k=>typeof out[k]==="boolean"),"Incomplete component configuration");
 return out;
}
export function planProduct(template,blueprint,company,request,existing=null){
 check(template.schemaVersion===1&&template.templateKey==="universal-product"&&template.templateVersion===blueprint.templateVersion&&company.templateVersion===template.templateVersion,"Template version mismatch");
 check(key(request.key)&&typeof request.name==="string"&&request.name.trim()&&template.productTypes.includes(request.type),"Invalid product identity or type");
 const products=index(company.products,"product"),repos=index(company.repositories,"repository"),projects=index(company.projects,"project");
 const roles=index(blueprint.repositoryRoles,"role"),profiles=index(blueprint.projectProfiles,"profile"),components=index(template.components,"component");
 check(existing?existing.key===request.key&&products.has(request.key):!products.has(request.key),"Product key collision or immutable key mismatch");
 check(![...products.values()].some(p=>p.key!==request.key&&p.name.trim().toLowerCase()===request.name.trim().toLowerCase()),"Product name collision");
 if(existing){
  check(existing.schemaVersion===1&&existing.templateKey===template.templateKey&&existing.templateVersion===template.templateVersion,"Existing record version mismatch");
  check(JSON.stringify(existing.repositoryKeys)===JSON.stringify(products.get(request.key).repositoryKeys)&&JSON.stringify(existing.projectKeys)===JSON.stringify(products.get(request.key).projectKeys),"Existing record associations differ from catalog");
 }
 const selected=switches(template,request.components??{},existing?switches(template,existing.components,{}):template.typeDefaults[request.type]);
 const mappings=request.resources??{};
 check(mappings&&typeof mappings==="object"&&!Array.isArray(mappings),"Invalid resource mappings");
 for(const k of Object.keys(mappings))check(components.has(k)&&selected[k],"Mapping for unknown or disabled component: "+k);
 const record={schemaVersion:1,templateKey:template.templateKey,templateVersion:template.templateVersion,key:request.key,name:request.name.trim(),type:request.type,status:existing?.status??"active",description:request.description??existing?.description??"",owner:request.owner===undefined?existing?.owner??null:request.owner,components:selected,repositoryKeys:[...(existing?.repositoryKeys??[])],projectKeys:[...(existing?.projectKeys??[])]};
 check(typeof record.description==="string"&&(record.owner===null||typeof record.owner==="string"),"Invalid metadata");
 const operations=[],needed=new Set(),used=new Map();
 const add=(kind,k)=>{const a=record[kind==="repository"?"repositoryKeys":"projectKeys"];if(!a.includes(k))a.push(k)};
 const requirement=(component,kind,definition)=>{
  const field=kind==="repository"?"repositories":"projects",choices=mappings[component.key]?.[field]??{};
  check(choices&&typeof choices==="object"&&!Array.isArray(choices),"Invalid mapping group");
  const selectedKey=choices[definition],source=kind==="repository"?repos:projects,attribute=kind==="repository"?"role":"profile";
  const restricted=kind==="repository"&&definition==="customer-support";
  const dedup=kind+":"+definition+":"+String(selectedKey??"unresolved");
  if(!selectedKey){
   const k=kind+":"+definition;
   if(!needed.has(k)){needed.add(k);operations.push({decision:"SELECT_OR_PROPOSE_RESOURCE",kind,definition,components:[component.key],restricted})}
   else operations.find(x=>x.decision==="SELECT_OR_PROPOSE_RESOURCE"&&x.kind===kind&&x.definition===definition).components.push(component.key);
   return;
  }
  check(key(selectedKey)&&source.has(selectedKey)&&source.get(selectedKey)[attribute]===definition,"Unknown or mismatched resource: "+selectedKey);
  check(source.get(selectedKey).visibility===undefined||source.get(selectedKey).visibility==="private","Public resource not allowed");
  if(!used.has(dedup)){used.set(dedup,operations.length);operations.push({decision:"VERIFY_EXISTING_RESOURCE",kind,key:selectedKey,definition,components:[component.key],restricted})}
  else operations[used.get(dedup)].components.push(component.key);
  // Restricted support repositories must never enter general product associations.
  if(!restricted)add(kind,selectedKey);
 };
 for(const c of components.values()){
  if(!selected[c.key]){
   if(existing?.components[c.key])operations.push({decision:"REVIEW_DETACHMENT",component:c.key,retainData:true});
   continue;
  }
  const m=mappings[c.key]??{};check(m&&typeof m==="object"&&!Array.isArray(m)&&Object.keys(m).every(k=>["repositories","projects"].includes(k)),"Invalid component mapping");
  for(const [field,defs] of [["repositories",c.repositoryRoles],["projects",c.projectProfiles]])for(const k of Object.keys(m[field]??{}))check(defs.includes(k),"Unexpected mapping requirement: "+k);
  for(const r of c.repositoryRoles){check(roles.has(r),"Unknown template role");requirement(c,"repository",r)}
  for(const p of c.projectProfiles){check(profiles.has(p),"Unknown template profile");requirement(c,"project",p)}
 }
 return {schemaVersion:1,mode:"OFFLINE_PRODUCT_PLAN_ONLY",operation:existing?"update":"create",canApply:false,requiresAdministratorReview:true,record,operations,unresolved:operations.filter(x=>x.decision==="SELECT_OR_PROPOSE_RESOURCE").length,notes:["No resources created, deleted or adopted; no access granted.","Verify live organization, native registry IDs, project links, field options and restricted support access before provisioning.","Disabled components retain all prior associations until reviewed detachment."]};
}
