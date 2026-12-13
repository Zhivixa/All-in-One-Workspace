import {readFileSync,appendFileSync} from "node:fs";
import {syncScope} from "./workspace-sync-policy.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const registry=read("registry/resources.json"),policy=read("registry/sync-policy.json");
if(process.env.GITHUB_ACTIONS!=="true"||process.env.GITHUB_REPOSITORY!==registry.organization+"/aio-workspace-config"||String(process.env.GITHUB_REPOSITORY_ID)!==registry.systemRepositories.config.id||!process.env.GITHUB_OUTPUT)throw Error("Trusted config workflow only");
const repos=syncScope(registry,policy);
appendFileSync(process.env.GITHUB_OUTPUT,"repositories="+repos.map(r=>r.name).join(",")+"\nhas_work="+String(repos.length>1)+"\n");
console.log("Explicit registered repository scope verified: "+repos.length+" repositories");
