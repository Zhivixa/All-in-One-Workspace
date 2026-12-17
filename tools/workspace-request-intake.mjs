// Trusted request intake: fixed business schema, immutable request and plan bindings.
// No network, execution, elevated permissions, or native writes.
import {createHash} from "node:crypto";
import {planProject,planNewProduct} from "./workspace-provisioning-plan.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const id=x=>typeof x==="string"&&/^[1-9][0-9]*$/.test(x);
const commit=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
const key=x=>typeof x==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x)&&x.length<=42&&!["constructor","prototype"].includes(x);
const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const fields=(x,names)=>plain(x)&&Object.keys(x).every(k=>names.includes(k));
const title=x=>typeof x==="string"&&x.trim().length>0&&x.trim().length<=100&&!/[\x00-\x1f\x7f]/.test(x);
const canonical=x=>Array.isArray(x)?x.map(canonical):plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
export const digest=x=>createHash("sha256").update(JSON.stringify(canonical(x))).digest("hex");
export const blobHash=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
export function requestPolicy(registry,ownerId){
 check(registry.schemaVersion===2&&Object.keys(registry.systemRepositories??{}).length===1&&id(registry.organizationId)&&id(registry.systemRepositories.config.id)&&id(ownerId),"Invalid installed request-policy identity");
 return {schemaVersion:1,enabled:true,organizationId:registry.organizationId,configRepositoryId:registry.systemRepositories.config.id,submitterIds:[ownerId],mode:"preview-only"};
}
export function verifyRequestContext({repository,registry,policy,pr,changedFiles,actor,permission,baseSha,expectedHeadSha}){
 check(registry?.schemaVersion===2&&Object.keys(registry.systemRepositories??{}).length===1&&policy?.schemaVersion===1&&policy.enabled===true&&policy.mode==="preview-only"&&policy.organizationId===registry.organizationId&&policy.configRepositoryId===registry.systemRepositories.config.id,"Request policy disabled or mismatched");
 check(id(policy.organizationId)&&id(policy.configRepositoryId)&&Array.isArray(policy.submitterIds)&&policy.submitterIds.length>0&&policy.submitterIds.every(id)&&new Set(policy.submitterIds).size===policy.submitterIds.length,"Invalid trusted submitter policy");
 check(repository&&repository.private===true&&repository.visibility==="private"&&!repository.archived&&!repository.fork&&repository.full_name===registry.organization+"/aio-workspace-config"&&String(repository.id)===policy.configRepositoryId&&String(repository.owner?.id)===policy.organizationId&&repository.node_id===registry.systemRepositories.config.nodeId,"Trusted repository identity mismatch");
 check(actor&&id(actor.id)&&policy.submitterIds.includes(actor.id)&&String(pr?.user?.id)===actor.id&&pr.user.login===actor.login&&permission?.permission==="admin"&&String(permission.user?.id)===actor.id,"Request submitter not authorized by native repository administration check");
 check(pr.state==="open"&&pr.draft===false&&Number.isSafeInteger(pr.number)&&pr.number>0&&String(pr.base?.repo?.id)===String(repository.id)&&String(pr.head?.repo?.id)===String(repository.id)&&pr.base.repo.full_name===repository.full_name&&pr.head.repo.full_name===repository.full_name,"Open same-repository request PR required");
 check(pr.base.ref===repository.default_branch&&commit(baseSha)&&pr.base.sha===baseSha&&commit(expectedHeadSha)&&pr.head.sha===expectedHeadSha&&pr.head.sha!==baseSha,"Request revision or trusted base changed");
 const branch=pr.head.ref?.match(/^aio-request\/([a-z0-9]+(?:-[a-z0-9]+)*)$/);
 check(branch&&key(branch[1]),"Invalid request branch");
 const path="requests/"+branch[1]+".json";
 check(pr.changed_files===1&&Array.isArray(changedFiles)&&changedFiles.length===1&&changedFiles[0].filename===path&&changedFiles[0].status==="added"&&commit(changedFiles[0].sha),"Exactly one newly added request JSON file allowed");
 return {organization:registry.organization,organizationId:policy.organizationId,configRepositoryId:policy.configRepositoryId,actorId:actor.id,prNumber:pr.number,baseSha,headSha:expectedHeadSha,requestId:branch[1],path,blobSha:changedFiles[0].sha};
}
export function parseRequest(bytes,context){
 check(Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=32768&&blobHash(bytes)===context.blobSha,"Request bytes, size or blob identity mismatch");
 const r=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
 check(fields(r,["kind","request"])&&["project","product"].includes(r.kind)&&plain(r.request),"Unsupported request envelope");
 const x=r.request;
 check(key(x.key)&&title(x.name),"Invalid business identity");
 if(r.kind==="project"){
  check(fields(x,["key","name","template","productKey","commonProjectKey"])&&key(x.template)&&(x.productKey===undefined||key(x.productKey))&&(x.commonProjectKey===undefined||key(x.commonProjectKey)),"Project request accepts business identity, template, optional product and registered common project only");
 }else{
  check(fields(x,["key","name","type","components","projectNames"])&&["software","hardware","hybrid","service"].includes(x.type),"Product request accepts the universal template only");
  if(x.components!==undefined)check(plain(x.components)&&Object.keys(x.components).every(key)&&Object.values(x.components).every(v=>typeof v==="boolean"),"Invalid product switches");
  if(x.projectNames!==undefined)check(plain(x.projectNames)&&Object.keys(x.projectNames).every(key)&&Object.values(x.projectNames).every(title),"Invalid project title overrides");
 }
 return r;
}
export function buildRequestPreview(context,bytes,{registry,definitions,blueprint,master,productTemplate,installedVersion}){
 const request=parseRequest(bytes,context);
 check(installedVersion?.schemaVersion===2&&installedVersion.repositoryKind==="config"&&installedVersion.organizationId===context.organizationId&&installedVersion.repositoryId===context.configRepositoryId&&commit(installedVersion.sourceCommit),"Installed configuration identity mismatch");
 const plan=request.kind==="project"?planProject(definitions,blueprint,master,registry,request.request):planNewProduct(definitions,productTemplate,blueprint,master,registry,request.request);
 check((plan.projects?.length??1)>0,"At least one product component must be selected");
 const binding={...context,version:installedVersion.version,sourceCommit:installedVersion.sourceCommit,registryDigest:digest(registry),definitionDigest:digest({definitions,blueprint,master,productTemplate}),requestDigest:digest(request),planDigest:digest(plan)};
 return {schemaVersion:1,status:"PREVIEW_VERIFIED",binding,reviewDigest:digest(binding),request,plan,canApply:false};
}
export function verifyPreviewReceipt(preview,receipt){
 check(receipt?.status==="PREVIEW_VERIFIED"&&receipt.canApply===false&&receipt.reviewDigest===preview.reviewDigest&&digest(receipt.binding)===digest(preview.binding)&&digest(receipt.request)===digest(preview.request)&&digest(receipt.plan)===digest(preview.plan),"Preview receipt does not match the current immutable request, actor, registry or plan");
 return true;
}
