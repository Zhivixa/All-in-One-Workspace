function assert(ok,msg){if(!ok)throw new Error(msg)}

function slug(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}

function index(items,kind,property="key",caseSensitive=false){assert(Array.isArray(items),kind+" must be an array");const m=new Map();for(const x of items){assert(x&&typeof x[property]==="string"&&x[property].trim(),kind+" missing "+property);const k=caseSensitive?x[property]:x[property].toLowerCase();assert(!m.has(k),"Duplicate "+kind+" "+property+": "+x[property]);m.set(k,x)}return m}

function validate(master,blueprint,company){
 assert(master.schemaVersion===1&&blueprint.schemaVersion===1&&company.schemaVersion===1,"Unsupported schema");
 assert(master.templateVersion===blueprint.templateVersion&&company.templateVersion===master.templateVersion,"Version mismatch");
 assert(company.organization&&typeof company.organization.login==="string"&&/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(company.organization.login),"Invalid organization login");
 const wf=index(master.workflows,"workflow"),rr=index(blueprint.repositoryRoles,"repository role"),pp=index(blueprint.projectProfiles,"project profile"),repos=index(company.repositories,"repository"),projects=index(company.projects,"project"),products=index(company.products,"product"),fields=index(master.fields,"field");
 index(company.repositories,"repository","name");index(company.projects,"project","title");index(master.types,"issue type","name");index(master.views,"view","name");index(blueprint.teams,"team");
 for(const m of [repos,projects,products])for(const x of m.values())assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x.key),"Invalid semantic key: "+x.key);
 for(const w of wf.values()){assert(Array.isArray(w.stages)&&new Set(w.stages).size===w.stages.length&&w.stages.includes(w.initial)&&w.stages.includes(w.terminal),"Invalid stages: "+w.key);for(const [from,to] of Object.entries(w.transitions)){assert(w.stages.includes(from)&&Array.isArray(to)&&to.every(t=>w.stages.includes(t)),"Invalid transition: "+w.key+" "+from)}assert(w.stages.every(s=>Object.hasOwn(w.transitions,s)),"Missing transitions: "+w.key)}
 for(const r of rr.values()){assert(r.workflows.every(k=>wf.has(k)),"Unknown role workflow: "+r.key);if(r.required)assert([...repos.values()].filter(x=>x.role===r.key).length===1,"Exactly one required repository role: "+r.key)}
 for(const r of repos.values()){assert(/^[a-z0-9][a-z0-9._-]{0,99}$/i.test(r.name),"Invalid repository name: "+r.name);assert(rr.has(r.role),"Unknown role: "+r.role);assert(!r.visibility||r.visibility==="private","Only private repositories supported")}
 for(const p of pp.values()){assert(["workflow","reporting"].includes(p.kind),"Invalid profile kind");assert(p.kind==="workflow"?wf.has(p.workflow):p.workflow===null,"Invalid profile workflow");if(p.kind==="workflow")assert(JSON.stringify(p.statusOptions)===JSON.stringify(wf.get(p.workflow).stages),"Profile stage mismatch");assert(p.fieldKeys.every(k=>fields.has(k)&&!blueprint.privacy.customerFields.includes(k)),"Invalid or restricted project field")}
 for(const p of projects.values()){assert(pp.has(p.profile),"Unknown project profile: "+p.profile);assert(!p.visibility||p.visibility==="private","Only private projects supported");assert(Array.isArray(p.repositoryKeys)&&new Set(p.repositoryKeys).size===p.repositoryKeys.length,"Invalid project associations");const profile=pp.get(p.profile);for(const k of p.repositoryKeys){assert(repos.has(k),"Unknown project repository: "+k);const role=rr.get(repos.get(k).role);assert(profile.kind==="reporting"? !["customer-support","company-config"].includes(role.key):role.workflows.includes(profile.workflow),"Repository workflow/privacy mismatch: "+p.key+" / "+k)}}
 for(const p of products.values()){assert(typeof p.name==="string"&&p.name.trim(),"Missing product name");for(const [keys,m] of [[p.repositoryKeys,repos],[p.projectKeys,projects]]){assert(Array.isArray(keys)&&new Set(keys).size===keys.length,"Invalid product associations");for(const k of keys)assert(m.has(k),"Unknown product association: "+k)}assert(p.repositoryKeys.every(k=>!["customer-support","company-config"].includes(repos.get(k).role)),"Restricted product source")}
 return {repos,projects,rr,pp};
}

function labelsFor(master,company,role,repoKey,policy){
 const out=new Map();const add=(name,color,description)=>out.set(name,{name,color,description});
 for(const key of role.workflows){const w=master.workflows.find(x=>x.key===key);add("workflow:"+key,"5319E7","Workflow: "+w.name);for(const s of w.stages)add("stage:"+slug(s),"1D76DB","Canonical stage: "+s)}
 if(role.workflows.length){for(const t of master.types){if(!policy.roleAllowedTypes[role.key].includes(t.name))continue;add("type:"+slug(t.name),"0E8A16","Logical work type: "+t.name)}
 for(const p of company.products)if(role.key==="customer-support"||p.repositoryKeys.includes(repoKey))add("product:"+p.key,"BFD4F2","Product: "+p.name);
 const keys=role.key==="customer-support"?["communication-channel","support-level"]:["software","hardware","manufacturing","product-planning"].includes(role.key)?["severity"]:[];
 for(const f of master.fields.filter(x=>keys.includes(x.key)))for(const o of f.options)add(f.key+":"+slug(o),"FBCA04",f.name+": "+o)}
 return [...out.values()].sort((a,b)=>a.name.localeCompare(b.name));
}

function validatePolicy(master,blueprint,policy){
 assert(policy&&policy.schemaVersion===1&&policy.compatibleTemplateVersion===master.templateVersion,"Missing or incompatible business rules");
 assert(policy.roleAllowedTypes&&policy.workflowRules,"Missing business rules");
 const roleKeys=blueprint.repositoryRoles.map(r=>r.key);
 assert(Object.keys(policy.roleAllowedTypes).length===roleKeys.length&&roleKeys.every(k=>Object.hasOwn(policy.roleAllowedTypes,k)),"Role/type policy coverage mismatch");
 for(const r of blueprint.repositoryRoles){const types=policy.roleAllowedTypes[r.key];assert(Array.isArray(types)&&new Set(types).size===types.length&&types.every(t=>master.types.some(x=>x.name===t)),"Invalid role/type policy: "+r.key);assert(r.workflows.length>0||types.length===0,"Non-work role cannot define issue types");}
 assert(Object.keys(policy.workflowRules).length===master.workflows.length,"Workflow rule coverage mismatch");
 for(const w of master.workflows){const r=policy.workflowRules[w.key];assert(r&&typeof r.terminalEvidence==="string"&&r.terminalEvidence.trim()&&r.conditional&&Object.entries(r.conditional).every(([s,e])=>w.stages.includes(s)&&typeof e==="string"&&e.trim()),"Invalid workflow rule: "+w.key)}
}

function plan(master,blueprint,company,inventory,registry,policy){
 validatePolicy(master,blueprint,policy);
 const {repos,projects,rr,pp}=validate(master,blueprint,company),login=company.organization.login.toLowerCase();
 for(const x of [inventory,registry])assert(x.schemaVersion===1&&x.organization&&typeof x.organization.login==="string"&&x.organization.login.toLowerCase()===login&&typeof x.organization.id==="string"&&x.organization.id.trim(),"Organization scope mismatch");
 assert(inventory.organization.id===registry.organization.id,"Organization ID mismatch");assert(registry.templateVersion===company.templateVersion,"Registry version mismatch");assert(typeof inventory.complete==="boolean","Inventory completeness must be explicit");
 const actions=[];
 for(const [kind,desired,property] of [["repositories",[...repos.values()],"name"],["projects",[...projects.values()],"title"],["teams",blueprint.teams.map(t=>({...t,name:t.key})),"name"]]){
  const live=index(inventory[kind],kind+" inventory","id",true),bindings=registry[kind];assert(bindings&&typeof bindings==="object"&&!Array.isArray(bindings),"Missing registry "+kind);
  const seen=new Set();for(const [key,id] of Object.entries(bindings)){assert(typeof id==="string"&&id.trim()&&!seen.has(id),"Duplicate or invalid registry ID: "+kind+" "+key);seen.add(id)}
  for(const o of live.values()){assert(o.ownerId===inventory.organization.id,"Foreign resource in "+kind+" inventory");assert(typeof o[property]==="string"&&o[property].trim(),"Missing inventory name/title")}
  const wanted=new Set(desired.map(d=>d.key));for(const [key,id] of Object.entries(bindings))if(!wanted.has(key))actions.push({kind,key,id,decision:"REVIEW_ORPHAN",reason:"Not in desired catalog; never delete"});
  for(const d of desired){const target=d[property],id=Object.hasOwn(bindings,d.key)?bindings[d.key]:null;let decision,reason;
   if(id){const o=live.get(id);if(!o){decision="BLOCKED";reason="Bound ID absent; refresh inventory, do not recreate"}else if(kind!=="teams"&&o.visibility!=="private"){decision="BLOCKED";reason="Private visibility not verified"}else if(o[property]!==target){decision="REVIEW_DRIFT";reason="Bound ID preserved; name/title differs"}else{decision="BOUND_REVIEW";reason="Identity matched; configuration and access not yet verified"}}
   else if([...live.values()].some(o=>o[property].toLowerCase()===target.toLowerCase())){decision="BLOCKED";reason="Unbound name/title collision; explicit adoption required"}
   else if(!inventory.complete){decision="NOT_VERIFIED";reason="Incomplete inventory; cannot infer absence"}
   else{decision="PROPOSE_CREATE";reason="Absent from supplied complete inventory; approval and live recheck required"}
   const a={kind,key:d.key,target,decision,reason,...(id?{id}:{})};
   if(kind==="repositories"){const r=rr.get(d.role);a.desired={role:d.role,visibility:"private",forms:r.forms,labels:labelsFor(master,company,r,d.key,policy),proposedAccess:r.access}}
   if(kind==="projects"){const p=pp.get(d.profile);a.desired={profile:d.profile,visibility:"private",repositoryKeys:d.repositoryKeys,statusSource:p.statusSource,statusOptions:p.statusOptions,fieldKeys:p.fieldKeys,views:p.views}}
   if(kind==="teams")a.desired={description:d.description,members:[]};actions.push(a);
  }
 }
 const counts={};for(const a of actions)counts[a.decision]=(counts[a.decision]||0)+1;
 return {schemaVersion:1,templateVersion:company.templateVersion,organization:inventory.organization,mode:"OFFLINE_PLAN_ONLY",canApply:false,counts,actions,notes:["Inventory is administrator-supplied, not authenticated by this tool.","No API calls, credentials, automatic adoption, permission grants, writes or deletion.","All settings, fields, memberships and permissions require live verification."]};
}

export { assert, validate, plan };
