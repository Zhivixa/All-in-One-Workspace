// Publisher-side signing only. Private key never committed, uploaded or printed.
import {readFileSync,writeFileSync} from "node:fs";
import {createPrivateKey,sign} from "node:crypto";
const [manifestPath,keyPath,outPath,...rest]=process.argv.slice(2);
if(!manifestPath||!keyPath||!outPath||rest.length)throw Error("Usage: node tools/sign-workspace-release.mjs manifest.json offline-key.pem aio-system-release.json");
const bytes=readFileSync(manifestPath),m=JSON.parse(bytes.toString("utf8")),key=createPrivateKey(readFileSync(keyPath));
if(m.schemaVersion!==2||m.releaseApproved!==true||m.channel!=="stable"||!m.assets?.config||!m.assets?.assistant||key.asymmetricKeyType!=="ed25519")throw Error("Explicit approved stable manifest and Ed25519 key required");
writeFileSync(outPath,JSON.stringify({manifestBase64:bytes.toString("base64"),signature:sign(null,bytes,key).toString("base64")},null,2)+"\n",{flag:"wx",mode:0o600});
console.log("Signed release envelope created locally. Review before publication.");
