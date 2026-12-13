// Generation 2 canonical issue routing; no native writes or credentials.
const check=(v,m)=>{if(!v)throw Error(m)};
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
export function syncScope(registry,policy){
 check(registry?.schemaVersion===2&&policy?.schemaVersion===2&&policy.enabled===true&&policy.organizationId===registry.organizationId&&policy.configRepositoryId===registry.systemRepositories.config.id&&Array.isArray(policy.actorIds)&&policy.actorIds.length>0&&policy.actorIds.every(x=>/^[1-9][0-9]*$/.test(x))&&new Set(policy.actorIds).size===policy.actorIds.length,"Invalid explicit synchronization activation");
 const repos=[registry.systemRepositories.config,...Object.values(registry.repositories)];
 check(repos.length<=21&&repos.every(r=>/^[a-z0-9][a-z0-9-]{0,99}$/.test(r.name)&&/^[1-9][0-9]*$/.test(r.id)&&typeof r.nodeId==="string"&&r.nodeId)&&new Set(repos.map(r=>r.id)).size===repos.length&&new Set(repos.map(r=>r.name)).size===repos.length,"Invalid or excessive repository scope");
 return repos;
}
export function canonicalRoute(registry,master,blueprint,business,repoKey,issue,actors,policy){
 const r=registry.repositories[repoKey];
 check(r&&issue&&String(issue.repositoryId)===r.id&&typeof issue.nodeId==="string"&&Array.isArray(issue.labels)&&issue.labels.every(x=>typeof x==="string")&&new Set(issue.labels).size===issue.labels.length,"Issue identity/classification invalid");
 const labels=prefix=>issue.labels.filter(x=>x.startsWith(prefix+":")).map(x=>x.slice(prefix.length+1));
 const [routes,w,s,t,products]=["project","workflow","stage","type","product"].map(labels);
 if(!routes.length)return null;
 check(routes.length===1&&Object.hasOwn(registry.projects,routes[0]),"Ambiguous or unregistered Project route");
 const p=registry.projects[routes[0]],role=blueprint.repositoryRoles.find(x=>x.key===r.role),profile=blueprint.projectProfiles.find(x=>x.key===p.profile);
 check(p.repositoryKeys.includes(repoKey)&&p.repositoryNodeIds.includes(r.nodeId)&&role?.workflows.includes(p.workflow)&&profile?.workflow===p.workflow,"Project/repository/workflow mismatch");
 check(Array.isArray(actors)&&actors.length>0&&actors.every(a=>policy.actorIds.includes(a.id)&&["admin","maintain","write","triage"].includes(a.permission)),"Unapproved native actor");
 check(w.length===1&&w[0]===p.workflow&&s.length===1&&t.length===1&&business.roleAllowedTypes[r.role]?.some(x=>slug(x)===t[0]),"Invalid canonical workflow/stage/type");
 const wf=master.workflows.find(x=>x.key===p.workflow),stage=wf?.stages.find(x=>slug(x)===s[0]);
 check(stage&&profile.statusOptions.includes(stage)&&issue.state===(stage===wf.terminal?"closed":"open"),"Native state/stage mismatch");
 check(p.productKey?products.length===1&&products[0]===p.productKey:products.length===0,"Product route mismatch");
 const select=(name,option)=>{const f=p.fields.filter(x=>x.name===name);check(f.length===1&&f[0].dataType==="SINGLE_SELECT","Missing bound field: "+name);const o=f[0].options.filter(x=>x.name===option);check(o.length===1,"Missing bound option: "+option);return {fieldId:f[0].id,optionId:o[0].id,name:option}};
 const result={mode:"REGISTRY_PROJECT_PROJECTION_PLAN_ONLY",issueId:String(issue.id),issueNodeId:issue.nodeId,projectId:p.id,desiredStatus:select("Status",stage)};
 if(p.productKey){const product=registry.products[p.productKey];check(product?.status==="active"&&product.projectKeys.includes(routes[0])&&product.repositoryKeys.includes(repoKey),"Product binding mismatch");result.desiredProduct=select("Product",product.name)}
 return result;
}
