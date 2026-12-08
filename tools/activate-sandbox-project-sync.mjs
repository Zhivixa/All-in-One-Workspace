#!/usr/bin/env node
// One-time administrator activation for the registered sandbox fixture. Secrets stay local.
import {spawnSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {createSign} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import {pathToFileURL} from "node:url";
const check=(ok,msg)=>{if(!ok)throw Error(msg)};

const path="config/deployment/project-sync.json";

function gh(args,input){const r=spawnSync("gh",args,{encoding:"utf8",input,timeout:60000,maxBuffer:8*1024*1024,windowsHide:true,env:{...process.env,GH_HOST:"github.com"}});check(!r.error&&r.status===0,"GitHub CLI operation failed: "+args.slice(0,2).join(" ")+"; inspect current state before retry");return r.stdout}
const api=p=>JSON.parse(gh(["api","--hostname","github.com","--method","GET",p]));
const pages=p=>{const x=JSON.parse(gh(["api","--hostname","github.com","--paginate","--slurp",p]));check(Array.isArray(x)&&x.every(Array.isArray),"Incomplete collaborator inventory");return x.flat()};

const b64=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
const expectedPermissions={contents:"read",issues:"read",metadata:"read",organization_projects:"write"};
const exactPermissions=p=>p&&Object.entries(expectedPermissions).every(([k,v])=>p[k]===v)&&Object.entries(p).every(([k,v])=>expectedPermissions[k]===v);
async function request(endpoint,token,method="GET"){
 const r=await fetch("https://api.github.com"+endpoint,{method,headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},signal:AbortSignal.timeout(30000)});
 check(r.ok,"GitHub App verification failed: "+method+" "+endpoint+" (HTTP "+r.status+")");
 return r.status===204?null:await r.json();
}
export async function activateSync({org,orgId,bootId,registerApp,openBrowser}){
 const target=org+"/company-config";
 const readConfig=()=>{const f=api("repos/"+target+"/contents/"+path+"?ref=main");check(f.encoding==="base64","Invalid config");return {sha:f.sha,value:JSON.parse(Buffer.from(f.content,"base64").toString("utf8"))}};
 check(Number(process.versions.node.split(".")[0])>=20&&stdin.isTTY,"Node 20+ and interactive terminal required");
 check(/^[a-z0-9][a-z0-9-]*-sandbox$/i.test(org??"")&&[orgId,bootId].every(x=>/^[1-9][0-9]*$/.test(x)),"Provide a registered disposable sandbox organization and exact IDs");
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use existing interactive gh login without token/debug overrides");
 const user=api("user"),member=api("user/memberships/orgs/"+org),boot=api("repos/"+target);
 check(String(boot.id)===bootId&&String(boot.owner.id)===orgId&&boot.private===true&&boot.default_branch==="main"&&boot.permissions?.admin===true&&String(member.organization?.id)===orgId&&member.state==="active"&&member.role==="admin"&&String(member.user?.id)===String(user.id),"Wrong organization, bootstrap or authenticated owner");
 const verifyWriters=()=>{const writers=pages("repos/"+target+"/collaborators?affiliation=all&per_page=100");check(writers.some(x=>String(x.id)===String(user.id)&&x.permissions?.admin===true)&&writers.every(x=>x.permissions&&(!x.permissions.push&&!x.permissions.maintain&&!x.permissions.admin||String(x.id)===String(user.id))),"Bootstrap has another writer or unknown permissions; do not store App key")};
 verifyWriters();
 const before=readConfig(),c=before.value;
 const f=api("repos/"+target+"/contents/config/deployment/installation-state.json?ref=main"),registry=JSON.parse(Buffer.from(f.content,"base64").toString("utf8"));
 check(registry.organizationId===orgId&&registry.bootstrapId===bootId&&registry.prefix==="aio-poc-"&&/^[a-f0-9]{40}$/.test(registry.sourceCommit)&&c.schemaVersion===1&&c.organization===org&&c.organizationId===orgId&&c.bootstrapId===bootId&&c.sourceCommit===registry.sourceCommit&&Array.isArray(c.grants)&&c.grants.length===1&&c.enabled===c.apply&&typeof c.enabled==="boolean","Unexpected synchronization grant configuration");
 const expectedGrant=c.grants[0],bound=registry.repositories[expectedGrant.repositoryKey],project=registry.projects[expectedGrant.projectKey];
 check(bound&&project&&/^aio-poc-[a-z0-9-]+$/.test(bound.name)&&project.repositoryNodeIds.includes(bound.nodeId)&&JSON.stringify(expectedGrant.actorIds)===JSON.stringify([String(user.id)])&&/^[1-9][0-9]*$/.test(expectedGrant.issueId)&&/^[1-9][0-9]*$/.test(expectedGrant.issueNumber),"Owner-only registered fixture grant required");
 const source=api("repos/"+org+"/"+bound.name),issue=api("repos/"+org+"/"+bound.name+"/issues/"+expectedGrant.issueNumber);
 check(String(source.id)===bound.id&&source.node_id===bound.nodeId&&String(source.owner.id)===orgId&&source.private===true&&String(issue.id)===expectedGrant.issueId&&/^\[AIO-AC-[0-9]+\]/.test(issue.title??"")&&/^Synthetic acceptance fixture/.test(issue.body??""),"Fixture identity mismatch");
 // Verify every linked repository is visible to the installation token; otherwise the runner cannot verify the full native link set.
 const links=project.repositoryNodeIds;
 check(Array.isArray(links)&&links.length>0&&links.length<=20&&new Set(links).size===links.length,"Invalid Project link receipt");
 const linked=links.map(node=>{const matches=Object.values(registry.repositories).filter(r=>r.nodeId===node);check(matches.length===1,"Unregistered linked repository");const r=matches[0];check(/^aio-poc-[a-z0-9-]+$/.test(r.name),"Unexpected linked repository name");const live=api("repos/"+org+"/"+r.name);check(String(live.id)===r.id&&live.node_id===r.nodeId&&String(live.owner.id)===orgId&&live.private===true,"Linked repository identity mismatch");return r});
 const repositories=["company-config",...linked.map(r=>r.name)],expectedIds=[bootId,...linked.map(r=>r.id)];
 const desiredScope=repositories.join(",");
 const vars=()=>Object.fromEntries(JSON.parse(gh(["variable","list","--repo",target,"--json","name,value"])).map(v=>[v.name,v.value]));
 const v=vars();
 const runs=()=>JSON.parse(gh(["run","list","--repo",target,"--workflow","aio-project-sync.yml","--event","workflow_dispatch","--limit","20","--json","databaseId,headSha,status,conclusion,url"]));
 const verifiedRun=run=>{
  if(!run||run.status!=="completed")return false;
  if(run.conclusion!=="success")throw Error("Synchronization run failed: "+run.url+"; inspect the failure before retry");
  const detail=JSON.parse(gh(["run","view",String(run.databaseId),"--repo",target,"--json","jobs,conclusion,status,url"]));
  check(detail.status==="completed"&&detail.conclusion==="success"&&detail.jobs?.some(j=>j.name==="reconcile"&&j.conclusion==="success"&&j.steps?.some(s=>s.name==="Reconcile explicitly granted issues"&&s.conclusion==="success")),"No successful reconciliation step in "+run.url);
  console.log("SYNCHRONIZATION VERIFIED: "+run.url);return true;
 };
 const dispatch=async()=>{
  const head=api("repos/"+target+"/git/ref/heads/main").object.sha,old=new Set(runs().map(r=>r.databaseId));
  gh(["workflow","run","aio-project-sync.yml","--repo",target,"--ref","main"]);
  for(let i=0;i<15;i++){
   const fresh=runs().filter(r=>r.headSha===head&&!old.has(r.databaseId));
   check(fresh.length<=1,"Multiple new dispatches; inspect Actions rather than assume a result");
   if(fresh.length&&verifiedRun(fresh[0]))return {status:"VERIFIED",url:fresh[0].url};
   await new Promise(resolve=>setTimeout(resolve,8000));
  }
  console.log("Dispatch submitted; terminal reconciliation not yet verified: https://github.com/"+target+"/actions/workflows/aio-project-sync.yml");
  return {status:"DISPATCH_SUBMITTED"};
 };
 const set=(name,value)=>gh(["variable","set",name,"--repo",target,"--body",value]);
 const ask=async prompt=>{const rl=createInterface({input:stdin,output:stdout});try{return (await rl.question(prompt)).trim()}finally{rl.close()}};
 if(v.AIO_PROJECT_SYNC_ENABLED==="true"){
  check(c.enabled&&c.apply&&v.AIO_SYNC_APP_CLIENT_ID,"Existing activation incomplete; inspect before changing credentials");
  if(v.AIO_SYNC_REPOSITORIES===desiredScope){console.log("Already activated; no App, secret or configuration changed.");const latest=runs()[0];return {status:verifiedRun(latest)?"VERIFIED":"ALREADY_ACTIVATED_PENDING",url:latest?.url}}
  const old=(v.AIO_SYNC_REPOSITORIES??"").split(",");
  check(old.length>0&&old.every(r=>repositories.includes(r)),"Existing scope includes unexpected repositories; manual review required");
  console.log("Existing App must see all registered linked repositories (read-only): "+desiredScope);
  const missing=repositories.filter(r=>!old.includes(r));console.log("Additional read-only repositories requiring browser approval: "+missing.join(", "));
  const url="https://github.com/organizations/"+encodeURIComponent(org)+"/settings/installations";
  console.log("Open the existing App installation, select exactly the listed repositories, and save: "+url);
  if(openBrowser)openBrowser(url);
  check(await ask("After approving the exact repository selection in GitHub, type UPDATE SCOPE "+org+": ")==="UPDATE SCOPE "+org,"Scope update declined; no variables changed");
  verifyWriters();check(readConfig().sha===before.sha,"Configuration changed");
  set("AIO_SYNC_REPOSITORIES",desiredScope);
  check(vars().AIO_SYNC_REPOSITORIES===desiredScope,"Scope readback failed");
  console.log("Scope updated. Existing key retained.");return await dispatch();
 }
 check(!v.AIO_SYNC_REPOSITORIES||v.AIO_SYNC_REPOSITORIES===desiredScope,"Existing inactive repository scope differs");
 let clientId,pem,registration;
 const mode=registerApp&&!v.AIO_SYNC_APP_CLIENT_ID?await ask("App setup: [N] new registration, [E] existing App, [S] skip: "):"E";
 check(/^[NES]$/i.test(mode),"Choose new, existing, or skip");
 if(/^s$/i.test(mode))return {status:"DISABLED"};
 if(/^n$/i.test(mode)){
  console.log("Required installation repositories: "+desiredScope+"; do not register a duplicate App.");
  registration=await registerApp(org,orgId);
  ({clientId,pem}=registration);
  const url="https://github.com/apps/"+registration.slug+"/installations/new";
  console.log("Approve installation on "+org+"; select only: "+desiredScope+"\n"+url);
  if(openBrowser)openBrowser(url);
  check(/^y(es)?$/i.test(await ask("Installed on the exact listed repositories in GitHub? [y/N] ")),"App registered but not activated. Reuse this App; do not register another.");
 }else{
  clientId=v.AIO_SYNC_APP_CLIENT_ID||await ask("Existing GitHub App Client ID: ");
  const pemPath=(await ask("Path to existing App private-key PEM file: ")).replace(/^"(.*)"$/,"$1");
  pem=readFileSync(pemPath,"utf8");
 }
 check(/^[a-zA-Z0-9.]+$/.test(clientId)&&(!v.AIO_SYNC_APP_CLIENT_ID||v.AIO_SYNC_APP_CLIENT_ID===clientId),"Invalid or conflicting Client ID");
 check(pem.includes("PRIVATE KEY-----"),"Not a private-key PEM");
 const now=Math.floor(Date.now()/1000),msg=b64({alg:"RS256",typ:"JWT"})+"."+b64({iat:now-60,exp:now+480,iss:clientId});
 const signer=createSign("RSA-SHA256");signer.update(msg);signer.end();const jwt=msg+"."+signer.sign(pem,"base64url");
 const app=await request("/app",jwt);
 check(String(app.owner?.id)===orgId,"App owner mismatch: expected "+org+", received "+(app.owner?.login??"unknown"));
 // GET /app does not guarantee a public boolean. Verify missing visibility via anonymous lookup.
 check(app.public===undefined||app.public===false,"App is not private: open Advanced and make it private");
 if(app.public===undefined){
  check(typeof app.slug==="string"&&/^[a-z0-9-]+$/.test(app.slug),"Cannot verify App slug");
  const visibility=await fetch("https://api.github.com/apps/"+encodeURIComponent(app.slug),{headers:{Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},redirect:"error",signal:AbortSignal.timeout(30000)});
  check(visibility.status===404,"Cannot verify private App: anonymous lookup returned HTTP "+visibility.status);
  console.log("Private App verified by authenticated identity and anonymous 404.");
 }
 if(!exactPermissions(app.permissions)){
  const actual=app.permissions??{},missing=Object.entries(expectedPermissions).filter(([k,v])=>actual[k]!==v).map(([k,v])=>k+": expected "+v+", received "+(actual[k]??"missing")),extra=Object.entries(actual).filter(([k])=>!Object.hasOwn(expectedPermissions,k)).map(([k,v])=>k+": unexpected "+v);
  throw Error("App permission mismatch: "+[...missing,...extra].join("; "));
 }
 const installs=await request("/app/installations?per_page=100",jwt);
 check(Array.isArray(installs)&&installs.length>0,"App not installed: select Install App and only the two approved repositories");
 check(Array.isArray(installs)&&installs.length===1&&String(installs[0].account?.id)===orgId&&installs[0].repository_selection==="selected"&&!installs[0].suspended_at&&exactPermissions(installs[0].permissions),"App installation scope or permissions mismatch");
 const token=await request("/app/installations/"+installs[0].id+"/access_tokens",jwt,"POST");
 check(typeof token.token==="string","Installation token unavailable");
 try{const available=await request("/installation/repositories?per_page=100",token.token);check(available.total_count===expectedIds.length&&available.repositories.length===expectedIds.length&&expectedIds.every(id=>available.repositories.some(r=>String(r.id)===id&&r.private===true&&String(r.owner.id)===orgId)),"App must be installed only on all approved linked repositories")}finally{await request("/installation/token",token.token,"DELETE")}
 console.log("App ownership, exact permissions and complete Project repository installation verified.");
 verifyWriters();check(readConfig().sha===before.sha,"Activation config changed; stop");
 set("AIO_PROJECT_SYNC_ENABLED","false");set("AIO_SYNC_APP_CLIENT_ID",clientId);set("AIO_SYNC_REPOSITORIES",desiredScope);
 gh(["secret","set","AIO_SYNC_APP_PRIVATE_KEY","--repo",target,"--app","actions"],pem);
 if(!c.enabled){
  const next={...c,enabled:true,apply:true};
  const result=JSON.parse(gh(["api","--hostname","github.com","--method","PUT","repos/"+target+"/contents/"+path,"--input","-"],JSON.stringify({message:"Authorize automatic projection for the synthetic acceptance issue",sha:before.sha,branch:"main",content:Buffer.from(JSON.stringify(next,null,2)+"\n").toString("base64")})));
  check(result.content?.sha===readConfig().sha&&JSON.stringify(readConfig().value)===JSON.stringify(next),"Activation configuration readback failed");
 }
 verifyWriters();
 const live=readConfig().value;check(live.enabled&&live.apply&&JSON.stringify(live.grants)===JSON.stringify([expectedGrant]),"Activation config drift");
 set("AIO_PROJECT_SYNC_ENABLED","true");check(vars().AIO_PROJECT_SYNC_ENABLED==="true","Activation variable readback failed");
 return await dispatch();
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const [org,orgId,bootId]=process.argv.slice(2);activateSync({org,orgId,bootId}).catch(e=>{console.error("Activation stopped: "+e.message);process.exitCode=1})}
