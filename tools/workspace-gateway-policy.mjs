// Fixed business provisioning authorization. No arbitrary API or command execution.
const check=(v,m)=>{if(!v)throw Error(m)};
export const provisioningPermissions=Object.freeze({metadata:"read",repository_creation:"write",administration:"read",contents:"write",issues:"write",pull_requests:"read",members:"read",organization_projects:"write"});
export const gatewayEnvironment="aio-provisioning";
const id=x=>typeof x==="string"&&/^[1-9][0-9]*$/.test(x);
const hash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
export function exactPermissions(actual,expected){
 return actual&&Object.keys(actual).length===Object.keys(expected).length&&Object.entries(expected).every(([k,v])=>actual[k]===v);
}
export function verifyProvisioningApp(app,installs,organizationId,expectedAppId){
 check(id(organizationId)&&id(expectedAppId)&&app&&String(app.id)===expectedAppId&&String(app.owner?.id)===organizationId&&app.public!==true&&exactPermissions(app.permissions,provisioningPermissions),"Provisioning App identity, privacy or exact least-privilege permissions mismatch");
 check(Array.isArray(installs)&&installs.length===1,"Exactly one installation required");
 const i=installs[0];
 check(id(String(i.id))&&String(i.account?.id)===organizationId&&i.target_type==="Organization"&&i.repository_selection==="all"&&!i.suspended_at&&exactPermissions(i.permissions,provisioningPermissions),"Provisioning App requires an active All repositories installation on the exact organization");
 return String(i.id);
}
export function validateGatewayPolicy(policy,registry,preview){
 check(policy?.schemaVersion===1&&policy.enabled===true&&policy.organizationId===registry.organizationId&&policy.configRepositoryId===registry.systemRepositories.config.id&&id(policy.appId)&&Array.isArray(policy.ownerIds)&&policy.ownerIds.length===1&&id(policy.ownerIds[0])&&policy.ownerIds[0]===preview.binding.actorId&&((policy.securityMode==="standard"&&policy.environment===null)||(policy.securityMode==="enhanced"&&policy.environment===gatewayEnvironment)),"Gateway disabled or identity mismatch");
 check(policy.organizationId===preview.binding.organizationId&&policy.configRepositoryId===preview.binding.configRepositoryId&&preview.status==="PREVIEW_VERIFIED"&&preview.canApply===false&&hash(preview.reviewDigest)&&sha(preview.binding.baseSha),"Preview does not bind the activated gateway");
 return true;
}
export function validateApproval({event,comment,preview,now=Date.now()}){
 const expected="AIO APPLY "+preview.reviewDigest;
 check(event?.action==="created"&&event.issue?.pull_request&&event.issue.number===preview.binding.prNumber&&event.issue.state==="open"&&event.sender?.type==="User"&&event.comment?.user?.type==="User"&&comment?.user?.type==="User","Native human-account PR comment event required");
 check(id(String(comment.id))&&String(comment.id)===String(event.comment.id)&&String(event.sender.id)===preview.binding.actorId&&String(event.comment.user.id)===preview.binding.actorId&&String(comment.user.id)===preview.binding.actorId&&event.sender.login===comment.user.login,"Approval actor identity mismatch");
 check(event.comment.body===expected&&comment.body===expected&&comment.created_at===comment.updated_at&&event.comment.created_at===comment.created_at,"Exact unedited digest-bound approval required");
 const t=Date.parse(comment.created_at);check(Number.isFinite(t)&&t<=now+30000&&now-t<=10*60*1000,"Approval expired");
 return "aio-provisioning-attempt-"+preview.reviewDigest;
}
export function verifyOwnerMembership(member,actorId,organizationId){
 check(member?.state==="active"&&member.role==="admin"&&String(member.user?.id)===actorId&&String(member.organization?.id)===organizationId,"Live organization owner membership required");
 return true;
}
export function verifyProtectedEnvironment(env,branches,defaultBranch){
 check(env?.name===gatewayEnvironment&&env.deployment_branch_policy?.custom_branch_policies===true&&env.deployment_branch_policy?.protected_branches===false&&Array.isArray(branches)&&branches.length===1&&branches[0].name===defaultBranch&&branches[0].type==="branch","Gateway environment must allow only the exact default branch");
 return true;
}
export function verifyTokenScope(repositories,expected,organizationId){
 check(expected.length>0&&expected.length<=22&&new Set(expected.map(r=>r.id)).size===expected.length&&repositories?.total_count===expected.length&&Array.isArray(repositories.repositories)&&repositories.repositories.length===expected.length&&expected.every(r=>repositories.repositories.some(x=>String(x.id)===r.id&&x.node_id===r.nodeId&&x.name===r.name&&x.private===true&&String(x.owner?.id)===organizationId)),"Exact private repository token scope mismatch");
 return true;
}
