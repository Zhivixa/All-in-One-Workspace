import {readFileSync} from "node:fs";
import {requireWorkflowWrite} from "./workflow-execution-guard.mjs";
import {createHash,sign} from "node:crypto";
import {validateManifest,verifyRepository,provision,check} from "./repository-provisioner.mjs";
import {validateExecution,validateInstallation} from "./provisioning-context.mjs";

const env=process.env;
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const manifest=read("../config/deployment/repositories.json");
const blueprint=read("../config/company-blueprint.json");
const event=JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,"utf8"));
validateExecution(manifest,event,env);
const entries=validateManifest(manifest,blueprint);
const mode=env.PROVISION_MODE;
const org=encodeURIComponent(manifest.organization.login);
const digest=(value)=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const report=value=>console.log(JSON.stringify(value));
const mask=value=>{check(typeof value==="string"&&value.length>10&&!/[\r\n]/.test(value),"Invalid credential format");console.log("::add-mask::"+value)};
function jwt(){
 const now=Math.floor(Date.now()/1000);
 const encode=v=>Buffer.from(JSON.stringify(v)).toString("base64url");
 const unsigned=encode({alg:"RS256",typ:"JWT"})+"."+encode({iat:now-60,exp:now+540,iss:env.COMPANY_PROVISION_APP_ID});
 const key=env.COMPANY_PROVISION_APP_KEY;
 check(typeof key==="string"&&key.includes("PRIVATE KEY"),"Missing GitHub App private key");
 return unsigned+"."+sign("RSA-SHA256",Buffer.from(unsigned),key).toString("base64url");
}
async function api(credential,method,path,body,accepted){
 check(typeof path==="string"&&path.startsWith("/")&&!path.startsWith("//")&&!path.includes(".."),"Invalid API path");
 const response=await fetch("https://api.github.com"+path,{method,redirect:"error",signal:AbortSignal.timeout(30000),headers:{Authorization:"Bearer "+credential,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body)});
 check(accepted.includes(response.status),method+" "+path+" returned HTTP "+response.status+"; stop and reconcile");
 return {status:response.status,data:response.status===204?null:await response.json()};
}
async function inspect(request){
 const decisions=[];
 for(const entry of entries){
  const r=await request("GET","/repos/"+org+"/"+encodeURIComponent(entry.name),undefined,[200,404]);
  if(r.status===200){
   check(entry.boundId,"Unbound collision: "+entry.name);
   decisions.push({...verifyRepository(r.data,manifest,entry),decision:"EXISTS_VERIFIED"});
  }else{
   check(!entry.boundId,"Bound repository missing: "+entry.name);
   decisions.push({key:entry.key,name:entry.name,role:entry.role,decision:"PROPOSE_CREATE",visibility:"private"});
  }
 }
 return decisions;
}
async function main(){
 if(mode==="plan"){
  report({mode,organization:manifest.organization,executionRepository:manifest.executionRepository,entries,liveInventoryVerified:false,canApply:false});
  return;
 }
 let token;
 try{
  await requireWorkflowWrite();
  const appJwt=jwt();mask(appJwt);
  const install=(await api(appJwt,"GET","/orgs/"+org+"/installation",undefined,[200])).data;
  validateInstallation(install,manifest,env.COMPANY_PROVISION_APP_ID);
  const permissions=mode==="apply"?{administration:"write",metadata:"read"}:{metadata:"read"};
  const created=(await api(appJwt,"POST","/app/installations/"+install.id+"/access_tokens",{permissions},[201])).data;
  token=created.token;mask(token);
  check(created.permissions?.metadata==="read"&&Object.entries(created.permissions).every(([k,v])=>permissions[k]===v),"Unexpected token permissions");
  if(mode==="apply")check(created.permissions.administration==="write","Missing administration write permission");
  const request=async(method,path,body,accepted)=>{if(method!=="GET")await requireWorkflowWrite();return api(token,method,path,body,accepted)};
  const boot=(await request("GET","/repos/"+org+"/company-config",undefined,[200])).data;
  check(String(boot.id)===manifest.executionRepository.id&&String(boot.owner?.id)===manifest.organization.id&&boot.private===true,"Bootstrap readback mismatch");
  const decisions=await inspect(request);
  const approval=digest({commit:env.GITHUB_SHA,manifest,blueprint,decisions});
  report({mode,organization:manifest.organization,decisions,approved_digest:approval,scope:"manifest repository names only"});
  if(mode==="inspect")return;
  check(event.inputs.approved_digest===approval,"Reviewed inspect digest changed; inspect again");
  const results=await provision(manifest,blueprint,request,report);
  report({mode:"apply",verified:results,warning:"Record verified IDs in private bindings before rerun; partial failure requires reconciliation."});
 }finally{
  if(token){try{await api(token,"DELETE","/installation/token",undefined,[204])}catch{console.error("Installation token revocation failed; review run and revoke if necessary.");process.exitCode=1}}
 }
}
main().catch(e=>{console.error(String(e.message??"Provisioning failed"));process.exitCode=1});
