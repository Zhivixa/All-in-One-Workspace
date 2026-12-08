#!/usr/bin/env node
// Read-only GitHub Actions intake. Never checks out, imports or executes request-branch files.
import {readFileSync,writeFileSync,appendFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {verifyRequestContext,buildRequestPreview} from "./workspace-request-intake.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const read=p=>JSON.parse(readFileSync(p,"utf8"));
function api(path){
 const r=spawnSync("gh",["api","--hostname","github.com","--method","GET",path],{encoding:"utf8",timeout:30000,maxBuffer:8*1024*1024});
 check(!r.error&&r.status===0,"Read-only native request verification failed");return JSON.parse(r.stdout);
}
function main(){
 check(process.env.GITHUB_ACTIONS==="true"&&process.env.GITHUB_EVENT_NAME==="pull_request_target"&&process.env.GITHUB_EVENT_PATH&&process.env.GH_TOKEN,"Trusted request-preview workflow required");
 const event=read(process.env.GITHUB_EVENT_PATH),target=process.env.GITHUB_REPOSITORY;
 check(/^[a-z0-9][a-z0-9-]*-sandbox\/aio-workspace-config$/i.test(target??""),"Candidate restricted to an approved Sandbox");
 const repository=api("repos/"+target);
 check(String(repository.id)===process.env.GITHUB_REPOSITORY_ID&&String(event.repository?.id)===String(repository.id)&&repository.private===true,"Native event repository mismatch");
 check(["opened","reopened","synchronize","ready_for_review"].includes(event.action)&&Number.isSafeInteger(event.number)&&event.number>0&&typeof event.sender?.login==="string"&&/^[A-Za-z0-9-]{1,39}$/.test(event.sender.login),"Unsupported request event");
 const base=api("repos/"+target+"/git/ref/heads/"+encodeURIComponent(repository.default_branch)).object.sha;
 check(process.env.GITHUB_SHA===base&&process.env.GITHUB_REF==="refs/heads/"+repository.default_branch,"Trusted default branch changed");
 const pr=api("repos/"+target+"/pulls/"+event.number);
 check(pr.head.sha===event.pull_request?.head?.sha&&pr.base.sha===event.pull_request?.base?.sha,"PR changed after event; use a fresh request event");
 const changedFiles=api("repos/"+target+"/pulls/"+event.number+"/files?per_page=2");
 const actor={id:String(event.sender.id),login:event.sender.login};
 const permission=api("repos/"+target+"/collaborators/"+encodeURIComponent(actor.login)+"/permission");
 const registry=read("registry/resources.json"),policy=read("registry/request-policy.json");
 const context=verifyRequestContext({repository,registry,policy,pr,changedFiles,actor,permission,baseSha:base,expectedHeadSha:event.pull_request.head.sha});
 // Only this exact file is fetched from the untrusted PR. Its bytes are parsed as JSON, never executed.
 const f=api("repos/"+target+"/contents/"+context.path+"?ref="+context.headSha);
 check(f.type==="file"&&f.encoding==="base64"&&f.sha===context.blobSha&&Number.isSafeInteger(f.size)&&f.size<=32768,"Request file identity or size mismatch");
 const bytes=Buffer.from(f.content,"base64");check(bytes.length===f.size,"Request file size mismatch");
 const conf=p=>read("core/config/"+p);
 const preview=buildRequestPreview(context,bytes,{registry,definitions:conf("project-templates.json"),blueprint:conf("company-blueprint.json"),master:conf("workspace-template.json"),productTemplate:conf("product-template.json"),installedVersion:read("installed-version.json")});
 // Recheck mutable event boundaries before publishing the preview.
 const last=api("repos/"+target+"/pulls/"+event.number);
 check(last.state==="open"&&last.head.sha===context.headSha&&last.base.sha===base&&api("repos/"+target+"/git/ref/heads/"+encodeURIComponent(repository.default_branch)).object.sha===base,"Request changed during preview");
 writeFileSync("aio-request-preview.json",JSON.stringify(preview,null,2)+"\n",{flag:"wx"});
 console.log(JSON.stringify({status:preview.status,reviewDigest:preview.reviewDigest,prNumber:context.prNumber,requestId:context.requestId,kind:preview.request.kind,projects:preview.plan.projects?.length??1,canApply:false}));
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,"## AIO request preview verified\n\nRequest: "+context.requestId+"\n\nReview digest: `"+preview.reviewDigest+"`\n\nNo repositories or Projects were created. Native execution requires a separate authorized route.\n");
}
try{main()}catch(e){console.error("PREVIEW STOPPED: "+String(e.message).replace(/[\r\n]/g," "));process.exitCode=1}
