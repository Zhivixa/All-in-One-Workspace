// Compare legacy form-derived classification with authoritative policy.
// This is a read-only migration proposal, never a label deletion tool.
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
export function planLabelMigration(master,blueprint,policy,company){
 check(master.templateVersion===blueprint.templateVersion&&master.templateVersion===policy.compatibleTemplateVersion&&master.templateVersion===company.templateVersion,"Version mismatch");
 const roles=new Map(blueprint.repositoryRoles.map(r=>[r.key,r]));
 const result=[];
 for(const r of company.repositories){
  const role=roles.get(r.role);check(role&&Array.isArray(policy.roleAllowedTypes[role.key]),"Missing role policy");
  const legacy=new Set(master.types.filter(t=>t.template&&role.forms.includes(t.template)).map(t=>"type:"+slug(t.name)));
  const canonical=new Set(policy.roleAllowedTypes[role.key].map(t=>"type:"+slug(t)));
  const allowed=company.products.filter(p=>role.key==="customer-support"||p.repositoryKeys.includes(r.key));
  for(const p of allowed)canonical.add("product:"+p.key);
  for(const p of company.products.filter(p=>p.repositoryKeys.includes(r.key)))legacy.add("product:"+p.key);
  const fields=role.key==="customer-support"?["communication-channel","support-level"]:["software","hardware","manufacturing","product-planning"].includes(role.key)?["severity"]:[];
  for(const k of fields){const field=master.fields.find(f=>f.key===k);check(field&&Array.isArray(field.options),"Missing field definition");for(const option of field.options)canonical.add(k+":"+slug(option))}
  const add=[...canonical].filter(x=>!legacy.has(x)).sort(),review=[...legacy].filter(x=>!canonical.has(x)).sort();
  result.push({key:r.key,role:r.role,addCandidates:add,retainAndReview:review,requiresAuditRegeneration:add.length>0||review.length>0});
 }
 return {mode:"OFFLINE_LEGACY_POLICY_COMPARISON",canApply:false,repositories:result,notes:["Compared legacy generated label names, not live label inventory.","No automatic delete, rename or overwrite. Existing issues and label metadata must be inspected.","Regenerate audit using authoritative role policy; review affected existing issues before activation.","Preserve original pinned reset verification; use an explicit versioned migration before changing installed assets."]};
}
