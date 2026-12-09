import {readFileSync,appendFileSync} from "node:fs";
import {readApprovedRelease} from "./workspace-release-reader.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8")),installed=read("installed-version.json"),policy=read("update-policy.json");
const {decision}=readApprovedRelease(installed,policy);
console.log(JSON.stringify(decision,null,2));
if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,"automatic="+String(decision.decision==="AUTOMATIC_CANDIDATE")+"\n");
console.log("CHECK ONLY: no files changed.");
