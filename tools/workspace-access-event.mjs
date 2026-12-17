// Pure verification of a native owner access request and its immutable approval.
import {createHash} from "node:crypto";
import {parseAccessRequest} from "./workspace-access-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const id=x=>/^[1-9][0-9]*$/.test(String(x??""));
const sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
const same=(a,b)=>typeof a==="string"&&typeof b==="string"&&a.toLowerCase()===b.toLowerCase();
export function accessEventBinding({event,repository,registry,policy,pr,files,comment,permission,base,actorId,mode,now=Date.now()}){
 check(["preview","apply"].includes(mode)&&sha(base)&&registry.schemaVersion===2&&/-sandbox$/i.test(registry.organization),"Sandbox access gateway only");
 check(Object.keys(registry.systemRepositories??{}).length===1&&repository.private===true&&repository.visibility==="private"&&!repository.archived&&!repository.fork&&same(repository.full_name,registry.organization+"/aio-workspace-config")&&String(repository.id)===registry.systemRepositories.config.id&&repository.node_id===registry.systemRepositories.config.nodeId&&String(repository.owner?.id)===registry.organizationId,"Protected configuration identity mismatch");
 check(policy.schemaVersion===1&&policy.enabled===true&&policy.organizationId===registry.organizationId&&policy.configRepositoryId===String(repository.id)&&policy.submitterIds?.length===1&&policy.submitterIds[0]===actorId,"Owner request policy mismatch");
 check(event.action==="created"&&event.issue?.pull_request&&event.issue.state==="open"&&String(event.repository?.id)===String(repository.id)&&id(actorId)&&event.sender?.type==="User"&&event.comment?.user?.type==="User"&&comment.user?.type==="User"&&String(event.sender.id)===actorId&&String(event.comment.user.id)===actorId&&String(comment.user.id)===actorId&&same(event.sender.login,comment.user.login),"Native human owner comment required");
 check(comment.id===event.comment.id&&comment.body===event.comment.body&&comment.created_at===comment.updated_at&&comment.created_at===event.comment.created_at&&same(comment.issue_url,"https://api.github.com/repos/"+repository.full_name+"/issues/"+event.issue.number),"Unedited comment identity mismatch");
 const time=Date.parse(comment.created_at);check(Number.isFinite(time)&&time<=now+30000&&now-time<=10*60*1000,"Approval expired");
 const digest=mode==="apply"?comment.body.match(/^AIO ACCESS APPLY ([a-f0-9]{64})$/)?.[1]:null;
 check(mode==="preview"?comment.body==="AIO ACCESS PREVIEW":!!digest,"Exact access command required");
 check(permission.permission==="admin"&&String(permission.user?.id)===actorId&&pr.user?.type==="User"&&String(pr.user.id)===actorId&&same(pr.user.login,event.sender.login),"Native request author and admin permission mismatch");
 check(pr.number===event.issue.number&&pr.state==="open"&&pr.draft===false&&String(pr.base?.repo?.id)===String(repository.id)&&String(pr.head?.repo?.id)===String(repository.id)&&pr.base.ref===repository.default_branch&&pr.base.sha===base&&sha(pr.head.sha)&&pr.head.sha!==base,"Open same-repository PR at exact trusted base required");
 const key=pr.head.ref?.match(/^aio-access\/([a-z0-9]+(?:-[a-z0-9]+)*)$/)?.[1];
 check(key&&key.length<=42,"Invalid access request branch");
 const path="access-requests/"+key+".json";
 check(pr.changed_files===1&&files.length===1&&files[0].filename===path&&files[0].status==="added"&&sha(files[0].sha),"Exactly one added access request JSON allowed");
 return {actorId,actorLogin:event.sender.login,prNumber:pr.number,path,headSha:pr.head.sha,baseSha:base,blobSha:files[0].sha,organizationId:registry.organizationId,configId:String(repository.id),approvedDigest:digest};
}
export function accessRequestFromBlob(f,binding){
 check(f.type==="file"&&f.encoding==="base64"&&f.sha===binding.blobSha&&Number.isSafeInteger(f.size)&&f.size>0&&f.size<=8192,"Invalid access request blob");
 const bytes=Buffer.from(f.content,"base64");
 check(bytes.length===f.size&&createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex")===binding.blobSha,"Access request blob hash mismatch");
 return parseAccessRequest(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)),{remote:true});
}
