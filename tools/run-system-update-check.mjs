// Read-only release detection. No credentials in files, no downloaded code execution.
import {spawnSync} from "node:child_process";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {planSystemUpdate} from "./workspace-update-plan.mjs";
const source="Zhivixa/All-in-One-Workspace",id="1487068031";
const check=(v,m)=>{if(!v)throw Error(m)};
const gh=a=>{const r=spawnSync("gh",a,{encoding:"utf8",timeout:90000,maxBuffer:8*1024*1024});check(!r.error&&r.status===0,"Read-only update check failed");return r.stdout};
const api=p=>JSON.parse(gh(["api","--hostname","github.com",p]));
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const installed=read("installed-version.json"),policy=read("update-policy.json");
check(policy.sourceRepository===source&&policy.sourceRepositoryId===id&&policy.marketplaceSynchronization===false,"Unexpected release source policy");
const upstream=api("repos/"+source);check(String(upstream.id)===id&&upstream.full_name===source&&!upstream.private,"Release source identity mismatch");
if(policy.mode==="manual"&&process.env.GITHUB_EVENT_NAME==="schedule"){console.log("MANUAL_MODE: no scheduled update check");process.exit(0)}
const releases=api("repos/"+source+"/releases?per_page=100");
const selected=releases.filter(r=>!r.draft&&!r.prerelease&&r.assets?.some(a=>a.name==="aio-system-release.json")).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at))[0];
if(!selected){console.log("NO_APPROVED_RELEASE");process.exit(0)}
check(/^[a-zA-Z0-9._-]+$/.test(selected.tag_name),"Unsupported release tag");
const asset=selected.assets.filter(a=>a.name==="aio-system-release.json");
check(asset.length===1&&/^sha256:[a-f0-9]{64}$/.test(asset[0].digest??""),"Release manifest digest missing or ambiguous");
const temp=mkdtempSync(join(tmpdir(),"aio-update-"));
try{
 gh(["release","download",selected.tag_name,"--repo",source,"--pattern","aio-system-release.json","--dir",temp]);
 const data=readFileSync(join(temp,"aio-system-release.json"));
 check("sha256:"+createHash("sha256").update(data).digest("hex")===asset[0].digest,"Release manifest digest mismatch");
 const candidate=JSON.parse(data.toString("utf8"));
 const commit=api("repos/"+source+"/commits/"+encodeURIComponent(selected.tag_name));
 check(candidate.sourceCommit===commit.sha,"Release tag/manifest commit mismatch");
 console.log(JSON.stringify(planSystemUpdate(installed,candidate,policy),null,2));
 console.log("CHECK ONLY: no repositories, plugins or configuration changed. Automatic apply and rollback require separate acceptance.");
}finally{rmSync(temp,{recursive:true,force:true})}
