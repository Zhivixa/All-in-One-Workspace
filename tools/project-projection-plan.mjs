// Determine the canonical forward-only Project Status projection from an issue.
// Registry data is an installation receipt, not a live permission or membership check.
const check=(v,m)=>{if(!v)throw Error(m)};
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
export function planProjectProjection(master,blueprint,policy,company,registry,input){
 check(master.templateVersion===blueprint.templateVersion&&master.templateVersion===policy.compatibleTemplateVersion&&master.templateVersion===company.templateVersion,"Version mismatch");
 check(registry.schemaVersion===1&&typeof input.organizationId==="string"&&input.organizationId===registry.organizationId&&input.bootstrapId===registry.bootstrapId&&input.sourceCommit===registry.sourceCommit,"Scope mismatch");
 const repo=company.repositories.find(x=>x.key===input.repositoryKey),project=company.projects.find(x=>x.key===input.projectKey);
 check(repo&&project&&project.repositoryKeys.includes(repo.key),"Repository is not assigned to target Project");
 const role=blueprint.repositoryRoles.find(x=>x.key===repo.role),profile=blueprint.projectProfiles.find(x=>x.key===project.profile);
 check(role&&profile?.kind==="workflow"&&role.workflows.includes(profile.workflow)&&profile.statusSource==="issue-label","Target is not a canonical workflow Project");
 const rb=registry.repositories[repo.key],pb=registry.projects[project.key],issue=input.issue;
 check(rb&&pb&&rb.role===repo.role&&rb.name===registry.prefix+repo.name&&pb.title===registry.prefix+project.title&&rb.id===input.repositoryId&&typeof rb.nodeId==="string"&&typeof pb.id==="string"&&pb.repositoryNodeIds?.includes(rb.nodeId),"Receipt identity or link mismatch");
 check(issue&&typeof issue.id==="string"&&issue.id.length>0&&issue.repositoryId===rb.id&&Array.isArray(issue.labels)&&issue.labels.every(x=>typeof x==="string"),"Issue identity or labels invalid");
 const group=k=>issue.labels.filter(x=>x.startsWith(k+":")).map(x=>x.slice(k.length+1));
 const [w,s,t,p]=["workflow","stage","type","product"].map(group);
 check(w.length===1&&w[0]===profile.workflow&&s.length===1&&t.length===1&&p.length<=1,"Ambiguous or mismatched classification");
 check(policy.roleAllowedTypes[role.key]?.some(x=>slug(x)===t[0]),"Work type not allowed by policy");
 const workflow=master.workflows.find(x=>x.key===w[0]),stage=workflow?.stages.find(x=>slug(x)===s[0]);
 check(stage&&profile.statusOptions.includes(stage)&&issue.state===(stage===workflow.terminal?"closed":"open"),"Stage/state mismatch");
 const fields=pb.fields.filter(x=>x.name==="Status");
 check(fields.length===1&&fields[0].dataType==="SINGLE_SELECT"&&typeof fields[0].id==="string","Status field receipt invalid");
 const options=fields[0].options.filter(o=>o.name===stage);
 check(options.length===1&&typeof options[0].id==="string","Status option receipt missing or ambiguous");
 const result={mode:"REGISTRY_PROJECT_PROJECTION_PLAN_ONLY",canApply:false,projectId:pb.id,repositoryId:rb.id,issueId:issue.id,issueNodeId:issue.nodeId??null,desiredStatus:{fieldId:fields[0].id,optionId:options[0].id,name:stage},pending:["LIVE_ACTOR_AUTHORIZATION","LIVE_PROJECT_AND_FIELD_IDENTITY","LIVE_PROJECT_ITEM_MEMBERSHIP","RE_READ_CURRENT_ISSUE_BEFORE_WRITE"]};
 if(!result.issueNodeId)result.pending.push("RESOLVE_NATIVE_ISSUE_NODE_ID");
 if(p.length){
  const product=company.products.find(x=>x.key===p[0]);
  check(product&&(role.key==="customer-support"||product.repositoryKeys.includes(repo.key)),"Product association not permitted");
  const productField=pb.fields.filter(x=>x.name==="Product");
  check(productField.length===1&&productField[0].dataType==="SINGLE_SELECT","Product field receipt invalid");
  const choice=productField[0].options.filter(x=>x.name===product.name);
  check(choice.length===1,"Product option receipt missing or ambiguous");
  result.desiredProduct={fieldId:productField[0].id,optionId:choice[0].id,name:product.name};
 }
 return result;
}
