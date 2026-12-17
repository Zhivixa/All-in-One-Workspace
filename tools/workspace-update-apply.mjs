// A signed release can update managed files only. No code download/execution from requests.
import {createHash,createPublicKey,verify} from "node:crypto";
const check=(v,m)=>{if(!v)throw Error(m)};
const hash=s=>createHash("sha256").update(s).digest("hex");
const blob=s=>{const b=Buffer.from(s);return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")};
const validPath=p=>typeof p==="string"&&p.startsWith("core/")&&p.length<=240&&!p.split("/").some(x=>!x||x==="."||x===".."||!/^[a-zA-Z0-9_.-]+$/.test(x));
export function verifyReleaseManifest(bytes,signature,keyPem){
 const key=createPublicKey(keyPem);check(key.asymmetricKeyType==="ed25519","Ed25519 release key required");
 check(Buffer.isBuffer(bytes)&&bytes.length<=1024*1024&&typeof signature==="string"&&/^[A-Za-z0-9+/]+={0,2}$/.test(signature)&&verify(null,bytes,key,Buffer.from(signature,"base64")),"Untrusted release signature");
 const r=JSON.parse(bytes.toString("utf8"));
 check(r.schemaVersion===2&&r.releaseApproved===true&&/^[a-f0-9]{40}$/.test(r.sourceCommit??"")&&r.assets&&typeof r.assets==="object","Invalid signed release manifest");
 return r;
}
export function buildManagedUpdate(kind,installed,release,current,contents){
 check(kind==="config"&&installed.layout==="single-config"&&Object.keys(release.assets??{}).length===1&&Array.isArray(release.assets.config)&&installed.repositoryKind===kind&&installed.schemaVersion===2&&release.schemaMigration!==true,"Unsupported repository/schema migration");
 check(release.previousVersion===installed.version&&release.previousSourceCommit===installed.sourceCommit,"Release is not an exact successor of the installed revision");
 const files=release.assets[kind];check(Array.isArray(files)&&files.length<=200,"Invalid release asset list");
 const seen=new Set(),changes=[];
 for(const f of files){
  check(validPath(f.path)&&!seen.has(f.path)&&typeof f.sourcePath==="string"&&/^(config|tools|starter|policy|docs)\/[a-zA-Z0-9_.\/-]+$/.test(f.sourcePath)&&!f.sourcePath.split("/").some(x=>!x||x==="."||x===".."),"Invalid or duplicate managed path");
  check(/^(core\/(config|tools|starter|docs)\/|core\/references\/(repository-manifest\.json|operating-contract\.md)$)/.test(f.path),"Outside native managed asset scope");
  seen.add(f.path);
  // Only explicit exact baseline writes; deletions and workflow changes require a separate migration.
  check((f.previousBlob===null||/^[a-f0-9]{40}$/.test(f.previousBlob))&&/^[a-f0-9]{40}$/.test(f.nextBlob)&&/^[a-f0-9]{64}$/.test(f.sha256),"Invalid release hashes");
  const live=current.get(f.path)??null;
  check(live===f.previousBlob,"Managed file drift: "+f.path+"; preserve local changes");
  const text=contents.get(f.sourcePath);
  check(typeof text==="string"&&Buffer.byteLength(text)<=1000000&&blob(text)===f.nextBlob&&hash(text)===f.sha256,"Release content hash mismatch: "+f.path);
  if(live!==f.nextBlob)changes.push({path:f.path,previousBlob:live,nextBlob:f.nextBlob,content:text});
 }
 return {kind,version:release.version,sourceCommit:release.sourceCommit,changes};
}
export function verifyProtectedTree(before,after,changes){
 const allowed=new Map(changes.map(f=>[f.path,f.nextBlob]));
 check(after.has("installed-version.json"),"Missing installed version receipt");
 allowed.set("installed-version.json",after.get("installed-version.json"));
 check([...before].every(([p,s])=>allowed.has(p)||after.get(p)===s)&&[...after].every(([p,s])=>allowed.has(p)?s===allowed.get(p):before.get(p)===s)&&[...allowed].every(([p,s])=>after.get(p)===s),"Protected path drift");
 return true;
}
