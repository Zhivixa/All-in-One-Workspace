// Read trusted default branch; fetch request data, never request-branch code.
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {verifyRequestContext,buildRequestPreview} from "./workspace-request-intake.mjs";
import {validateGatewayPolicy,validateApproval} from "./workspace-gateway-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
export const read=p=>JSON.parse(readFileSync(p,"utf8"));
export function get(path,token=process.env.GH_TOKEN){
 const r=spawnSync("gh",["api","--hostname","github.com","--method","GET",path],{env:{...process.env,GH_TOKEN:token},encoding:"utf8",timeout:30000,maxBuffer:8*1024*1024});
 check(!r.error&&r.status===0,"Native gateway event read failed: "+path);return JSON.parse(r.stdout);
}
export function readGatewayEvent(token){
 check(process.env.GITHUB_ACTIONS==="true"&&process.env.GITHUB_EVENT_NAME==="issue_comment"&&process.env.GITHUB_RUN_ATTEMPT==="1"&&process.env.GITHUB_EVENT_PATH,"Fresh trusted issue_comment execution required");
 const event=read(process.env.GITHUB_EVENT_PATH),target=process.env.GITHUB_REPOSITORY;
 check(/^[a-z0-9][a-z0-9-]*-sandbox\/aio-workspace-config$/i.test(target??""),"Approved disposable candidate only");
 const repository=get("repos/"+target,token);
 check(String(repository.id)===process.env.GITHUB_REPOSITORY_ID&&String(event.repository?.id)===String(repository.id)&&repository.private===true&&repository.has_issues===true,"Event repository mismatch or issues disabled");
 check(event.action==="created"&&event.issue?.pull_request&&Number.isSafeInteger(event.issue.number)&&event.issue.number>0&&Number.isSafeInteger(event.comment?.id)&&event.comment.id>0&&/^[A-Za-z0-9-]{1,39}$/.test(event.sender?.login??""),"Unsupported gateway event");
 const base=get("repos/"+target+"/git/ref/heads/"+encodeURIComponent(repository.default_branch),token).object.sha;
 check(process.env.GITHUB_SHA===base&&process.env.GITHUB_REF==="refs/heads/"+repository.default_branch,"Trusted default branch changed");
 const pr=get("repos/"+target+"/pulls/"+event.issue.number,token),changedFiles=get("repos/"+target+"/pulls/"+event.issue.number+"/files?per_page=2",token);
 const actor={id:String(event.sender.id),login:event.sender.login},permission=get("repos/"+target+"/collaborators/"+encodeURIComponent(actor.login)+"/permission",token);
 const registry=read("registry/resources.json"),policy=read("registry/request-policy.json"),gateway=read("registry/gateway-policy.json");
 const context=verifyRequestContext({repository,registry,policy,pr,changedFiles,actor,permission,baseSha:base,expectedHeadSha:pr.head.sha});
 const f=get("repos/"+target+"/contents/"+context.path+"?ref="+context.headSha,token);
 check(f.type==="file"&&f.encoding==="base64"&&f.sha===context.blobSha&&Number.isSafeInteger(f.size)&&f.size<=32768,"Request blob mismatch");
 const bytes=Buffer.from(f.content,"base64");check(bytes.length===f.size,"Request size mismatch");
 const conf=p=>read("core/config/"+p),definitions=conf("project-templates.json"),blueprint=conf("company-blueprint.json"),master=conf("workspace-template.json"),productTemplate=conf("product-template.json"),business=conf("business-rules.json"),installedVersion=read("installed-version.json");
 const preview=buildRequestPreview(context,bytes,{registry,definitions,blueprint,master,productTemplate,installedVersion});
 validateGatewayPolicy(gateway,registry,preview);
 const comment=get("repos/"+target+"/issues/comments/"+event.comment.id,token),attempt=validateApproval({event,comment,preview});
 check(comment.issue_url==="https://api.github.com/repos/"+target+"/issues/"+event.issue.number,"Comment belongs to another issue");
 return {event,target,repository,registry,gateway,actor,preview,attempt,definitions,blueprint,master,productTemplate,business,installedVersion};
}
