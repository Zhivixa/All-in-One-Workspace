#!/usr/bin/env node
// Owner-only App setup independent of any sample issue, Project or operational repository.
import {spawnSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {createSign} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import * as native from "./workspace-native.mjs";
import {registerApp,openBrowser,appPermissions} from "./github-app-manifest.mjs";
import {verifyScopedInstallation} from "./workspace-app-scope.mjs";
import {syncScope} from "./workspace-sync-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},pretty=x=>JSON.stringify(x,null,2)+"\n";
async function ask(prompt){const rl=createInterface({input:stdin,output:stdout});try{return (await rl.question(prompt)).trim()}finally{rl.close()}}
const b64=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
const exact=p=>p&&Object.keys(p).length===Object.keys(appPermissions).length&&Object.entries(appPermissions).every(([k,v])=>p[k]===v);
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use owner GitHub CLI session");
 const [organization,organizationId,configId,...rest]=process.argv.slice(2);
 check(rest.length<=1&&(!rest.length||rest[0]==="--apply")&&/^[a-z0-9][a-z0-9-]*-sandbox$/i.test(organization??"")&&[organizationId,configId].every(x=>/^[1-9][0-9]*$/.test(x??"")),"Usage: node core/tools/run-workspace-app-activation.mjs SANDBOX ORG_ID CONFIG_ID [--apply]");
 const {actor}=native.verifyOwner(organization,organizationId),actorId=String(actor.id),target=organization+"/aio-workspace-config",boot=native.api("repos/"+target);
 native.verifyPrivateRepo(boot,{organization,organizationId},"aio-workspace-config",{id:configId});native.ownerOnlyRepository(target,actorId);
 const parent=native.branchCommit(target,boot),registry=native.readBoundJson(target,"registry/resources.json",parent.sha);
 check(Object.keys(registry.systemRepositories).length===1&&native.readBoundJson(target,"installed-version.json",parent.sha).layout==="single-config"&&registry.organization===organization&&registry.organizationId===organizationId&&registry.systemRepositories.config.id===configId&&registry.systemRepositories.config.nodeId===boot.node_id,"Registry identity mismatch");
 const policy={schemaVersion:2,enabled:true,organizationId,configRepositoryId:configId,actorIds:[actorId]};
 const repos=syncScope(registry,policy);
 const vars=()=>Object.fromEntries(JSON.parse(native.gh(["variable","list","--repo",target,"--json","name,value"])).map(x=>[x.name,x.value]));
 const v=vars(),tree=native.treeMap(target,parent.tree.sha);
 check(v.AIO_WORKSPACE_SYNC_ENABLED!=="true"&&!tree.has("registry/sync-policy.json"),"Already activated or partially activated; inspect receipts rather than overwrite existing credentials");
 check(tree.has(".github/workflows/aio-workspace-sync.yml"),"Generic synchronization workflow not installed");
 console.log("APP PREVIEW: "+target+"; exact read-only issue/contents and Project write permissions; All or Selected installation accepted. Scoped token repositories: "+repos.map(r=>r.name).join(", "));
 if(!rest.length)return;
 check(stdin.isTTY&&await ask("Type "+organization+"/"+organizationId+" to authorize App registration or reuse (required exact confirmation; Enter alone cancels): ")===organization+"/"+organizationId,"Confirmation mismatch");
 const mode=await ask("Synchronization App setup:\n  N = Register a new GitHub App.\n  E = Reuse an existing registered App.\n  Choose N or E (required; no default): ");
 let clientId,pem;
 if(/^n$/i.test(mode)){
  check(!v.AIO_WORKSPACE_APP_CLIENT_ID,"Existing Client ID; reuse the App");
  const r=await registerApp(organization,organizationId);({clientId,pem}=r);
  const url="https://github.com/apps/"+r.slug+"/installations/new";console.log("Install on "+organization+" (All repositories or selected including: "+repos.map(r=>r.name).join(", ")+"): "+url);openBrowser(url);
  check(/^y(es)?$/i.test(await ask("Have you completed the GitHub App installation in your browser?\n  Y = Verify and continue; N or Enter = Stop here (default). Reuse the existing App when resuming.\n  Your choice: ")),"Installation not confirmed; reuse the registered App rather than creating another");
 }else{check(/^e$/i.test(mode),"Choose new or existing");clientId=v.AIO_WORKSPACE_APP_CLIENT_ID||await ask("Existing App Client ID (required; no default): ");pem=readFileSync((await ask("Local file path to the existing private-key PEM (required; do not paste the key itself): ")).replace(/^"(.*)"$/,"$1"),"utf8")}
 check(/^[a-zA-Z0-9.]+$/.test(clientId)&&pem.includes("PRIVATE KEY-----"),"Invalid App credential");
 const now=Math.floor(Date.now()/1000),msg=b64({alg:"RS256",typ:"JWT"})+"."+b64({iat:now-60,exp:now+480,iss:clientId}),sign=createSign("RSA-SHA256");sign.update(msg);sign.end();const jwt=msg+"."+sign.sign(pem,"base64url");
 const request=async(path,token,method="GET",body)=>{const r=await fetch("https://api.github.com"+path,{method,headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28",...(body===undefined?{}:{"Content-Type":"application/json"})},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:"error",signal:AbortSignal.timeout(30000)});check(r.ok,"App verification failed: "+method+" "+path+" (HTTP "+r.status+")");return r.status===204?null:r.json()};
 const app=await request("/app",jwt);check(String(app.owner?.id)===organizationId&&exact(app.permissions)&&app.public!==true,"App owner, permissions or privacy mismatch");
 if(app.public===undefined){check(/^[a-z0-9-]+$/.test(app.slug??""),"Invalid App slug");const v=await fetch("https://api.github.com/apps/"+app.slug,{redirect:"error",signal:AbortSignal.timeout(15000)});check(v.status===404,"Private App not verified")}
 const installs=await request("/app/installations?per_page=100",jwt);
 const selection=await verifyScopedInstallation({installs,orgId:organizationId,expectedIds:repos.map(r=>r.id),jwt,requester:request});
 const guard=()=>{native.verifyOwner(organization,organizationId,actorId);native.ownerOnlyRepository(target,actorId);check(native.branchCommit(target,boot).sha===parent.sha,"Registry changed; stop")};
 guard();
 const set=(name,value)=>native.gh(["variable","set",name,"--repo",target,"--body",value]);
 set("AIO_WORKSPACE_SYNC_ENABLED","false");set("AIO_WORKSPACE_APP_CLIENT_ID",clientId);
 const s=spawnSync("gh",["secret","set","AIO_WORKSPACE_APP_PRIVATE_KEY","--repo",target,"--app","actions"],{input:pem,encoding:"utf8",timeout:60000,windowsHide:true});
 check(!s.error&&s.status===0,"Private key storage not verified; inspect activation before retry");
 guard();const commit=native.commitFiles(target,boot,parent,new Map([["registry/sync-policy.json",pretty({...policy,installationMode:selection,appId:String(app.id)})]]),"Activate owner-scoped Project synchronization without sample data");
 check(native.readBoundJson(target,"registry/sync-policy.json",commit).appId===String(app.id),"Activation policy readback failed");
 set("AIO_WORKSPACE_SYNC_ENABLED","true");check(vars().AIO_WORKSPACE_SYNC_ENABLED==="true","Activation variable readback failed");
 console.log("APP ACTIVATION VERIFIED: "+selection+"; no sample resources created. Live workflow execution is a separate gate.");
}
main().catch(e=>{console.error("STOPPED: "+e.message);process.exitCode=1});
