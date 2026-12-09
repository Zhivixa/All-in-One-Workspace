// Narrow unattended projection: explicit fixture grants, native actor evidence, fixed mutations.
// This is not a general privileged command interface.
import {auditRules,auditSnapshot} from "./canonical-policy.mjs";
import {planProjectProjection} from "./project-projection-plan.mjs";
import {reconcileProjection,projectionDelta} from "./project-projection-executor.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const numeric=x=>typeof x==="string"&&/^[1-9][0-9]*$/.test(x);
const canonicalEvent=e=>["labeled","unlabeled","closed","reopened","transferred","renamed","converted_to_discussion"].includes(e.event);
export function authorizeAutomaticProjection({config,registry,master,blueprint,policy,company,grant,repository,issue,events,permissions}){
 check(config.schemaVersion===1&&config.organizationId===registry.organizationId&&config.bootstrapId===registry.bootstrapId&&config.sourceCommit===registry.sourceCommit&&registry.prefix==="aio-poc-","Installation identity mismatch");
 check(config.enabled===true&&numeric(config.organizationId)&&numeric(config.bootstrapId)&&/^[a-z0-9][a-z0-9-]*-sandbox$/i.test(config.organization)&&Array.isArray(config.grants)&&config.grants.length<=20,"Automatic sync not enabled or invalid scope");
 const matches=config.grants.filter(g=>g.repositoryKey===grant.repositoryKey&&g.issueNumber===grant.issueNumber);
 check(matches.length===1&&JSON.stringify(matches[0])===JSON.stringify(grant)&&numeric(grant.issueId)&&numeric(grant.issueNumber)&&Array.isArray(grant.actorIds)&&grant.actorIds.length>0&&grant.actorIds.every(numeric)&&new Set(grant.actorIds).size===grant.actorIds.length,"Explicit fixture grant required");
 const d=company.repositories.find(x=>x.key===grant.repositoryKey),rb=registry.repositories[grant.repositoryKey],role=blueprint.repositoryRoles.find(x=>x.key===d?.role);
 check(rb&&d&&role&&String(repository.id)===rb.id&&repository.node_id===rb.nodeId&&String(repository.owner?.id)===config.organizationId&&repository.owner?.login?.toLowerCase()===config.organization.toLowerCase()&&repository.name===rb.name&&repository.private===true&&!repository.archived&&!repository.fork,"Source repository scope mismatch");
 check(String(issue.id)===grant.issueId&&String(issue.number)===grant.issueNumber&&typeof issue.node_id==="string"&&!issue.pull_request&&/^\[AIO-AC-[0-9]+\]/.test(issue.title??"")&&/^Synthetic acceptance fixture/.test(issue.body??""),"Only explicitly granted synthetic issue is supported");
 check(Array.isArray(events)&&events.length<=1000&&permissions&&typeof permissions==="object","Complete native issue event inventory required");
 const actors=[issue.user,...events.filter(canonicalEvent).map(e=>e.actor)];
 for(const a of actors){const id=String(a?.id);check(grant.actorIds.includes(id)&&a?.type==="User"&&["admin","maintain","write"].includes(permissions[id]),"Untrusted native issue actor or insufficient current repository permission")}
 check(!events.some(e=>["transferred","converted_to_discussion"].includes(e.event)),"Transferred issue requires review");
 auditSnapshot(issue,auditRules(master,company,role,d.key,policy));
 const workflow=issue.labels.map(l=>l.name).find(n=>n.startsWith("workflow:")).slice(9);
 const projects=company.projects.filter(p=>p.repositoryKeys.includes(d.key)&&blueprint.projectProfiles.some(x=>x.key===p.profile&&x.kind==="workflow"&&x.workflow===workflow&&x.statusSource==="issue-label"));
 check(projects.length===1&&projects[0].key===grant.projectKey,"Canonical Project route is ambiguous or not granted");
 return planProjectProjection(master,blueprint,policy,company,registry,{organizationId:config.organizationId,bootstrapId:config.bootstrapId,sourceCommit:config.sourceCommit,repositoryKey:d.key,projectKey:grant.projectKey,repositoryId:rb.id,issue:{id:String(issue.id),nodeId:issue.node_id,repositoryId:rb.id,state:issue.state,labels:issue.labels.map(l=>l.name).sort()}});
}
export async function synchronizeGrantedIssue(adapter,{apply=false}={}){
 const preview=await adapter.read();
 const delta=projectionDelta(preview);
 if(!apply)return {status:"PREVIEW",issueId:preview.plan.issueId,delta};
 const result=await reconcileProjection(preview,adapter);
 return {issueId:preview.plan.issueId,...result};
}

 // Restricted App tokens may not see every registered Project repository.
 // Require the complete token-visible registered subset, never accept unknown links,
 // and keep the granted source link mandatory. Hidden links are not certified.
export function verifyScopedProjectLinks(registered,visible,tokenRepositories,source){
 const valid=x=>Array.isArray(x)&&x.every(s=>typeof s==="string"&&s.length>0)&&new Set(x).size===x.length;
 check(valid(registered)&&valid(visible)&&valid(tokenRepositories),"Invalid repository link inventory");
 const expected=registered.filter(id=>tokenRepositories.includes(id));
 check(expected.includes(source)&&visible.includes(source)&&expected.every(id=>visible.includes(id))&&visible.every(id=>registered.includes(id)),"Project repository link drift");
 return {registered:registered.length,visible:visible.length,required:expected.length,complete:visible.length===registered.length};
}

// Native Project membership/status events are generated by our own projection writes.
// Project membership and canonical field values are independently compared by the executor.
// Keep every non-projection event, issue content, timestamp and permission in the source guard.
export function sourceVersionInput(issue,events,permissions){
 const projectionEvents=new Set(["added_to_project_v2","project_v2_item_status_changed","project_v2_item_field_changed"]);
 return [issue.id,issue.node_id,issue.updated_at,issue.title,issue.body,issue.state,issue.state_reason,issue.labels.map(x=>x.name).sort(),events.filter(e=>!projectionEvents.has(e.event)).map(e=>[e.id,e.event,e.actor?.id]),permissions];
}
