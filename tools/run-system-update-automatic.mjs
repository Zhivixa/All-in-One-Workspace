// Runs with the target repository's own token. Never uses a broader App key.
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {requireWorkflowWrite} from "./workflow-execution-guard.mjs";
import {readApprovedRelease,releaseContents} from "./workspace-release-reader.mjs";
import {buildManagedUpdate,verifyProtectedTree} from "./workspace-update-apply.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},pretty=x=>JSON.stringify(x,null,2)+"\n";
function api(p,method="GET",body){
 const args=["api","--hostname","github.com","--method",method,p];if(body!==undefined)args.push("--input","-");
 const r=spawnSync("gh",args,{input:body===undefined?undefined:JSON.stringify(body),encoding:"utf8",timeout:60000,maxBuffer:16*1024*1024});
 check(!r.error&&r.status===0,"Repository update API failed; inspect actual head before retry");return JSON.parse(r.stdout);
}
const target=process.env.GITHUB_REPOSITORY;
const guard=()=>requireWorkflowWrite({supersede:true});
async function main(){
 check(process.env.GITHUB_ACTIONS==="true"&&["schedule","workflow_dispatch"].includes(process.env.GITHUB_EVENT_NAME)&&/^[a-z0-9][a-z0-9-]*-sandbox\/aio-workspace-(config|ai-assistant)$/i.test(target??""),"Candidate trusted sandbox system workflow required");
 await guard();
 const repo=api("repos/"+target),head=()=>api("repos/"+target+"/git/ref/heads/"+encodeURIComponent(repo.default_branch)).object.sha,commit=head();
 check(repo.private===true&&!repo.archived&&!repo.fork&&commit===process.env.GITHUB_SHA&&process.env.GITHUB_REF==="refs/heads/"+repo.default_branch&&String(repo.id)===process.env.GITHUB_REPOSITORY_ID,"Target identity or source mismatch");
 const installed=JSON.parse(readFileSync("installed-version.json","utf8")),policy=JSON.parse(readFileSync("update-policy.json","utf8"));
 const kind=repo.name==="aio-workspace-config"?"config":"assistant";
 check(installed.repositoryKind===kind&&installed.repositoryId===String(repo.id)&&installed.organizationId===String(repo.owner.id),"Installed version identity mismatch");
 const {release,decision}=readApprovedRelease(installed,policy);
 if(decision.decision!=="AUTOMATIC_CANDIDATE"){console.log("NO AUTOMATIC WRITE: "+decision.decision);return}
 const prior=api("repos/"+target+"/git/commits/"+commit);
 const tree=sha=>{const t=api("repos/"+target+"/git/trees/"+sha+"?recursive=1");check(!t.truncated,"Incomplete tree");return new Map(t.tree.filter(x=>x.type!=="tree").map(x=>[x.path,x.sha]))};
 const before=tree(prior.tree.sha),plan=buildManagedUpdate(kind,installed,release,before,releaseContents(release,kind));
 const version=pretty({...installed,version:release.version,sourceCommit:release.sourceCommit});
 const entries=[...plan.changes.map(f=>({path:f.path,mode:"100644",type:"blob",content:f.content})),{path:"installed-version.json",mode:"100644",type:"blob",content:version}];
 await guard();check(head()===commit,"Configuration changed");
 const t=api("repos/"+target+"/git/trees","POST",{base_tree:prior.tree.sha,tree:entries});verifyProtectedTree(before,tree(t.sha),plan.changes);
 const c=api("repos/"+target+"/git/commits","POST",{message:"Apply signed compatible AIO release "+release.version,tree:t.sha,parents:[commit]});
 await guard();check(head()===commit,"Concurrent update");
 api("repos/"+target+"/git/refs/heads/"+encodeURIComponent(repo.default_branch),"PATCH",{sha:c.sha,force:false});check(head()===c.sha,"Update readback mismatch");
 console.log(JSON.stringify({status:"VERIFIED",repositoryId:String(repo.id),before:commit,after:c.sha,version:release.version,paths:plan.changes.map(x=>x.path)}));
}
main().catch(e=>{console.error("UPDATE STOPPED: "+e.message);process.exitCode=1});
