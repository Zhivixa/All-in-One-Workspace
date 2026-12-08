#!/usr/bin/env node
// One-time administrator activation for the registered sandbox fixture. Secrets stay local.
import {spawnSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {createSign} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const [org,orgId,bootId]=process.argv.slice(2),target=org+"/company-config";
const path="config/deployment/project-sync.json";

function gh(args,input){const r=spawnSync("gh",args,{encoding:"utf8",input,timeout:60000,maxBuffer:8*1024*1024,windowsHide:true,env:{...process.env,GH_HOST:"github.com"}});check(!r.error&&r.status===0,"GitHub CLI operation failed: "+args.slice(0,2).join(" ")+"; inspect current state before retry");return r.stdout}
const api=p=>JSON.parse(gh(["api","--hostname","github.com","--method","GET",p]));
const pages=p=>{const x=JSON.parse(gh(["api","--hostname","github.com","--paginate","--slurp",p]));check(Array.isArray(x)&&x.every(Array.isArray),"Incomplete collaborator inventory");return x.flat()};
const readConfig=()=>{const f=api("repos/"+target+"/contents/"+path+"?ref=main");check(f.encoding==="base64","Invalid config");return {sha:f.sha,value:JSON.parse(Buffer.from(f.content,"base64").toString("utf8"))}};
const b64=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
const expectedPermissions={contents:"read",issues:"read",metadata:"read",organization_projects:"write"};
const exactPermissions=p=>p&&Object.entries(expectedPermissions).every(([k,v])=>p[k]===v)&&Object.entries(p).every(([k,v])=>expectedPermissions[k]===v);
async function request(endpoint,token,method="GET"){
 const r=await fetch("https://api.github.com"+endpoint,{method,headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},signal:AbortSignal.timeout(30000)});
 check(r.ok,"GitHub App verification failed: "+method+" "+endpoint+" (HTTP "+r.status+")");
 return r.status===204?null:await r.json();
}
async function main(){
 check(Number(process.versions.node.split(".")[0])>=20&&stdin.isTTY,"Node 20+ and interactive terminal required");
 check(process.argv.length===5&&/^[a-z0-9][a-z0-9-]*-sandbox$/i.test(org??"")&&[orgId,bootId].every(x=>/^[1-9][0-9]*$/.test(x)),"Provide a registered disposable sandbox organization and exact IDs");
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
 const repositories=["company-config",bound.name],expectedIds=[bootId,bound.id];
 const vars=()=>Object.fromEntries(JSON.parse(gh(["variable","list","--repo",target,"--json","name,value"])).map(v=>[v.name,v.value]));
 const v=vars();check(v.AIO_PROJECT_SYNC_ENABLED!=="true","Synchronization is already enabled; inspect Actions instead of repeating activation");
 check(!v.AIO_SYNC_REPOSITORIES||v.AIO_SYNC_REPOSITORIES===repositories.join(","),"Existing repository scope differs");
 const rl=createInterface({input:stdin,output:stdout});let clientId,pemPath;
 try{clientId=(await rl.question("GitHub App Client ID: ")).trim();pemPath=(await rl.question("Path to downloaded App private-key PEM file: ")).trim().replace(/^"(.*)"$/,"$1")}finally{rl.close()}
 check(/^[a-zA-Z0-9]+$/.test(clientId)&&(!v.AIO_SYNC_APP_CLIENT_ID||v.AIO_SYNC_APP_CLIENT_ID===clientId),"Invalid or conflicting Client ID");
 const pem=readFileSync(pemPath,"utf8");check(pem.includes("PRIVATE KEY-----"),"Not a private-key PEM");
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
 try{const available=await request("/installation/repositories?per_page=100",token.token);check(available.total_count===2&&available.repositories.length===2&&expectedIds.every(id=>available.repositories.some(r=>String(r.id)===id&&r.private===true&&String(r.owner.id)===orgId)),"App must be installed only on the two approved repositories")}finally{await request("/installation/token",token.token,"DELETE")}
 console.log("App ownership, permissions and two-repository installation verified.");
 verifyWriters();check(readConfig().sha===before.sha,"Activation config changed; stop");
 const set=(name,value)=>gh(["variable","set",name,"--repo",target,"--body",value]);
 set("AIO_PROJECT_SYNC_ENABLED","false");set("AIO_SYNC_APP_CLIENT_ID",clientId);set("AIO_SYNC_REPOSITORIES",repositories.join(","));
 gh(["secret","set","AIO_SYNC_APP_PRIVATE_KEY","--repo",target,"--app","actions"],pem);
 if(!c.enabled){
  const next={...c,enabled:true,apply:true};
  const result=JSON.parse(gh(["api","--hostname","github.com","--method","PUT","repos/"+target+"/contents/"+path,"--input","-"],JSON.stringify({message:"Authorize automatic projection for the synthetic acceptance issue",sha:before.sha,branch:"main",content:Buffer.from(JSON.stringify(next,null,2)+"\n").toString("base64")})));
  check(result.content?.sha===readConfig().sha&&JSON.stringify(readConfig().value)===JSON.stringify(next),"Activation configuration readback failed");
 }
 verifyWriters();
 const live=readConfig().value;check(live.enabled&&live.apply&&JSON.stringify(live.grants)===JSON.stringify([expectedGrant]),"Activation config drift");
 set("AIO_PROJECT_SYNC_ENABLED","true");check(vars().AIO_PROJECT_SYNC_ENABLED==="true","Activation variable readback failed");
 gh(["workflow","run","aio-project-sync.yml","--repo",target,"--ref","main"]);
 console.log("ACTIVATED: initial workflow dispatch submitted, not yet verified.");
 console.log("https://github.com/"+target+"/actions/workflows/aio-project-sync.yml");
}
main().catch(e=>{console.error("Activation stopped: "+e.message);process.exitCode=1});
