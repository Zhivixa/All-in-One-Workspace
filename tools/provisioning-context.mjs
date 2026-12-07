// Pure validation helpers; no credentials or network access.
function assert(ok,message){if(!ok)throw Error(message)}
const same=(a,b)=>typeof a==="string"&&typeof b==="string"&&a.toLowerCase()===b.toLowerCase();
const numeric=x=>typeof x==="string"&&/^[1-9][0-9]*$/.test(x);
function validateExecution(manifest,event,env){
 const m=manifest.organization,r=event.repository,o=r?.owner;
 assert(m&&numeric(m.id)&&/^[a-z0-9][a-z0-9-]{0,38}$/i.test(m.login),"Invalid organization");
 assert(manifest.executionRepository?.name==="company-config"&&numeric(manifest.executionRepository.id),"Bind the private bootstrap repository ID");
 assert(env.GITHUB_EVENT_NAME==="workflow_dispatch"&&env.GITHUB_ACTIONS==="true","Manual GitHub Actions execution only");
 assert(r?.private===true&&o?.type==="Organization"&&same(o.login,m.login)&&String(o.id)===m.id,"Wrong organization or public host");
 assert(r.name==="company-config"&&String(r.id)===manifest.executionRepository.id&&env.GITHUB_REPOSITORY_ID===manifest.executionRepository.id&&same(env.GITHUB_REPOSITORY,m.login+"/company-config"),"Wrong execution repository");
 assert(typeof r.default_branch==="string"&&env.GITHUB_REF==="refs/heads/"+r.default_branch&&/^[a-f0-9]{40}$/.test(env.GITHUB_SHA),"Default branch and immutable commit required");
 assert(["plan","inspect","apply"].includes(env.PROVISION_MODE)&&event.inputs?.mode===env.PROVISION_MODE,"Invalid mode");
 assert(!manifest.repositories.some(x=>x.role==="company-config"),"Bootstrap is already bound; do not provision a duplicate");
 if(env.PROVISION_MODE!=="plan"){
  assert(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(env.COMPANY_PROVISION_ADMIN??"")&&same(env.GITHUB_ACTOR,env.COMPANY_PROVISION_ADMIN)&&same(env.TRIGGERING_ACTOR,env.COMPANY_PROVISION_ADMIN),"Only the configured administrator may inspect or apply");
  assert(numeric(env.COMPANY_PROVISION_APP_ID),"App ID required");
  assert(event.inputs?.confirm_organization===m.login,"Confirm exact organization login");
 }
 if(env.PROVISION_MODE==="apply")assert(/^[a-f0-9]{64}$/.test(event.inputs?.approved_digest??""),"Reviewed inspect digest required");
}
function validateInstallation(data,manifest,appId){
 const o=data?.account;
 assert(numeric(String(data?.id))&&String(data.app_id)===appId&&data.target_type==="Organization"&&o?.type==="Organization"&&String(data.target_id)===manifest.organization.id&&String(o.id)===manifest.organization.id&&same(o.login,manifest.organization.login),"Wrong App installation");
 assert(data.repository_selection==="all"&&data.suspended_at===null&&data.permissions?.administration==="write","Installation must be active and approved for repository creation");
}
export {validateExecution,validateInstallation};
