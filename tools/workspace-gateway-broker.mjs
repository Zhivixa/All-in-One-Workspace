// App authentication is separate from user credentials and from the synchronization App.
import {createSign} from "node:crypto";
import {provisioningPermissions,exactPermissions,verifyProvisioningApp,verifyTokenScope} from "./workspace-gateway-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const b64=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
export async function createProvisioningBroker({clientId,pem,organizationId,appId,fetcher=fetch}){
 check(/^[a-zA-Z0-9.]+$/.test(clientId??"")&&typeof pem==="string"&&pem.includes("PRIVATE KEY-----"),"Provisioning App credential missing");
 const jwt=()=>{const now=Math.floor(Date.now()/1000),msg=b64({alg:"RS256",typ:"JWT"})+"."+b64({iat:now-60,exp:now+480,iss:clientId}),s=createSign("RSA-SHA256");s.update(msg);s.end();return msg+"."+s.sign(pem,"base64url")};
 const request=async(path,token,method="GET",body)=>{const r=await fetcher("https://api.github.com"+path,{method,headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2026-03-10",...(body===undefined?{}:{"Content-Type":"application/json"})},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:"error",signal:AbortSignal.timeout(30000)});check(r.ok,"Provisioning App request failed (HTTP "+r.status+"): "+method+" "+path);return r.status===204?null:r.json()};
 const app=await request("/app",jwt());
 if(app.public===undefined){check(/^[a-z0-9-]+$/.test(app.slug??""),"Invalid App slug");const p=await fetcher("https://api.github.com/apps/"+app.slug,{redirect:"error",signal:AbortSignal.timeout(15000)});check(p.status===404,"Private App not verified")}
 const installationId=verifyProvisioningApp(app,await request("/app/installations?per_page=100",jwt()),organizationId,appId);
 const issued=new Set();
 const revoke=async token=>{await request("/installation/token",token,"DELETE");issued.delete(token)};
 const mint=async(permissions,repositories)=>{
  const wanted={metadata:"read",...permissions};
  check(Object.entries(wanted).every(([k,v])=>provisioningPermissions[k]===v||provisioningPermissions[k]==="write"&&v==="read"),"Requested permission exceeds App policy");
  // The only unscoped tokens have metadata read or repository creation write; never broad contents/issue/admin write.
  if(!repositories)check(Object.keys(wanted).every(k=>["metadata","repository_creation"].includes(k)),"Broad token permission forbidden");
  else check(repositories.length>0&&repositories.length<=22&&repositories.every(r=>/^[1-9][0-9]*$/.test(r.id)&&Number.isSafeInteger(Number(r.id))),"Explicit repository IDs required");
  const result=await request("/app/installations/"+installationId+"/access_tokens",jwt(),"POST",{permissions:wanted,...(repositories?{repository_ids:repositories.map(r=>Number(r.id))}:{})});
  check(typeof result.token==="string"&&result.token.length>0,"Installation token unavailable");issued.add(result.token);
  try{
   check(exactPermissions(result.permissions,wanted),"Minted token permission mismatch");
   if(repositories)verifyTokenScope(await request("/installation/repositories?per_page=100",result.token),repositories,organizationId);
   return result.token;
  }catch(e){await revoke(result.token);throw e}
 };
 return {mint,revoke,close:async()=>{const failures=[];for(const token of [...issued])try{await revoke(token)}catch{failures.push(true)}if(failures.length)throw Error("One or more short-lived tokens could not be revoked; inspect App installation security")}};
}
