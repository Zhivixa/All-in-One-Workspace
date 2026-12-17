import assert from "node:assert/strict";
import {createHash,generateKeyPairSync,sign} from "node:crypto";
import {verifyReleaseManifest,buildManagedUpdate,verifyProtectedTree} from "./workspace-update-apply.mjs";
const blob=s=>createHash("sha1").update("blob "+Buffer.byteLength(s)+"\0").update(s).digest("hex");
const old="old\n",next="new\n",path="core/config/example.json",sourcePath="config/example.json",from="a".repeat(40),to="b".repeat(40);
const asset={path,sourcePath,previousBlob:blob(old),nextBlob:blob(next),sha256:createHash("sha256").update(next).digest("hex")};
const manifest={schemaVersion:2,releaseApproved:true,version:"0.3.1",previousVersion:"0.3.0",previousSourceCommit:from,sourceCommit:to,assets:{config:[asset]}};
const {publicKey,privateKey}=generateKeyPairSync("ed25519"),bytes=Buffer.from(JSON.stringify(manifest)),signature=sign(null,bytes,privateKey).toString("base64");
const verified=verifyReleaseManifest(bytes,signature,publicKey.export({type:"spki",format:"pem"}));
assert.throws(()=>verifyReleaseManifest(Buffer.from(JSON.stringify({...manifest,version:"9.0.0"})),signature,publicKey.export({type:"spki",format:"pem"})),/signature/);
const installed={schemaVersion:2,layout:"single-config",repositoryKind:"config",version:"0.3.0",sourceCommit:from},current=new Map([[path,blob(old)],["custom/notes.md","unchanged"],["registry/resources.json","registry"]]),contents=new Map([[sourcePath,next]]);
const p=buildManagedUpdate("config",installed,verified,current,contents);assert.equal(p.changes.length,1);
assert.throws(()=>buildManagedUpdate("config",installed,{...verified,assets:{config:[{...asset,path:"registry/resources.json"}]}},current,contents),/managed path/);
assert.throws(()=>buildManagedUpdate("config",installed,verified,new Map(),contents),/drift/);
assert.throws(()=>buildManagedUpdate("config",installed,verified,current,new Map([[sourcePath,"tampered"]])),/hash mismatch/);
const after=new Map(current);after.set(path,blob(next));after.set("installed-version.json","version");assert.equal(verifyProtectedTree(current,after,p.changes),true);
after.set("custom/notes.md","changed");assert.throws(()=>verifyProtectedTree(current,after,p.changes),/Protected path/);
console.log("Signed update verification, exact successor, managed-path allowlist, drift and protected-data checks passed.");

for(const path of ["core/unregistered/example.md","core/references/unknown.md","core/runtime/file.json"])assert.throws(()=>buildManagedUpdate("config",installed,{...verified,assets:{config:[{...asset,path}]}},current,contents),/Outside native managed asset scope/);
const nativeAsset={...asset,path:"core/references/operating-contract.md",sourcePath:"policy/operating-contract.md",previousBlob:null};
assert.equal(buildManagedUpdate("config",installed,{...verified,assets:{config:[nativeAsset]}},current,new Map([[nativeAsset.sourcePath,next]])).changes.length,1);

assert.throws(()=>buildManagedUpdate("config",{...installed,layout:undefined},verified,current,contents),/migration/);
assert.throws(()=>buildManagedUpdate("config",installed,{...verified,assets:{config:[asset],policy:[]}},current,contents),/migration/);
