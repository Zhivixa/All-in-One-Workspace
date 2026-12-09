// Read and verify an approved release envelope from the fixed public publisher.
import {spawnSync} from "node:child_process";
import {readFileSync,mkdtempSync,rmSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {verifyReleaseManifest} from "./workspace-update-apply.mjs";
import {planSystemUpdate} from "./workspace-update-plan.mjs";
const source="Zhivixa/All-in-One-Workspace",id="1487068031";
const check=(v,m)=>{if(!v)throw Error(m)};
const gh=a=>{const r=spawnSync("gh",a,{encoding:"utf8",timeout:90000,maxBuffer:8*1024*1024});check(!r.error&&r.status===0,"Release lookup failed");return r.stdout};
const api=p=>JSON.parse(gh(["api","--hostname","github.com",p]));
export function readApprovedRelease(installed,policy){
 check(policy.sourceRepository===source&&policy.sourceRepositoryId===id&&policy.marketplaceSynchronization===false,"Unexpected release source policy");
 if(policy.mode==="manual"&&process.env.GITHUB_EVENT_NAME==="schedule")return {decision:{decision:"MANUAL_MODE"}};
 if(!existsSync("custom/update-signing-public.pem"))return {decision:{decision:"TRUST_KEY_REQUIRED"}};
 const upstream=api("repos/"+source);check(String(upstream.id)===id&&upstream.full_name===source&&!upstream.private,"Publisher identity mismatch");
 const releases=api("repos/"+source+"/releases?per_page=100");
 const selected=releases.filter(r=>!r.draft&&!r.prerelease&&r.assets?.some(a=>a.name==="aio-system-release.json")).sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at))[0];
 if(!selected)return {decision:{decision:"NO_APPROVED_RELEASE"}};
 check(/^[a-zA-Z0-9._-]+$/.test(selected.tag_name),"Unsupported release tag");
 const asset=selected.assets.filter(a=>a.name==="aio-system-release.json");
 check(asset.length===1&&/^sha256:[a-f0-9]{64}$/.test(asset[0].digest??""),"Release envelope digest missing");
 const temp=mkdtempSync(join(tmpdir(),"aio-update-"));
 try{
  gh(["release","download",selected.tag_name,"--repo",source,"--pattern","aio-system-release.json","--dir",temp]);
  const data=readFileSync(join(temp,"aio-system-release.json"));check("sha256:"+createHash("sha256").update(data).digest("hex")===asset[0].digest,"Release envelope digest mismatch");
  const envelope=JSON.parse(data.toString("utf8"));check(typeof envelope.manifestBase64==="string"&&typeof envelope.signature==="string","Signed release envelope required");
  const release=verifyReleaseManifest(Buffer.from(envelope.manifestBase64,"base64"),envelope.signature,readFileSync("custom/update-signing-public.pem","utf8"));
  const commit=api("repos/"+source+"/commits/"+encodeURIComponent(selected.tag_name));check(release.sourceCommit===commit.sha,"Release tag/manifest commit mismatch");
  return {release,decision:planSystemUpdate(installed,release,policy)};
 }finally{rmSync(temp,{recursive:true,force:true})}
}
export function releaseContents(release,kind){
 check(Array.isArray(release.assets[kind])&&release.assets[kind].length<=200,"Invalid signed asset list");
 return new Map(release.assets[kind].map(f=>{check(typeof f.sourcePath==="string"&&/^(config|tools|starter|plugins|docs)\/[a-zA-Z0-9_.\/-]+$/.test(f.sourcePath)&&!f.sourcePath.split("/").some(x=>!x||x==="."||x===".."),"Invalid signed source path");const b=api("repos/"+source+"/contents/"+f.sourcePath+"?ref="+release.sourceCommit);check(b.type==="file"&&b.encoding==="base64","Missing release file");return [f.sourcePath,Buffer.from(b.content,"base64").toString("utf8")]}));
}
