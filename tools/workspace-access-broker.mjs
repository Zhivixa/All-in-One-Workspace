// Separate private access App; never expand the provisioning or synchronization App.
import {createSign} from "node:crypto";
import {exactPermissions} from "./workspace-gateway-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},b64=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
export const accessAppPermissions=Object.freeze({metadata:"read",members:"write",administration:"write"});
export function verifyAccessApp(app,installations,organizationId,appId){
 check(String(app?.id)===appId&&String(app.owner?.id)===organizationId&&app.public!==true&&exactPermissions(app.permissions,accessAppPermissions),"Access App identity/privacy/exact permissions mismatch");
 check(Array.isArray(installations)&&installations.length===1,"Exactly one access App installation required");
 const i=installations[0];
 check(String(i.account?.id)===organizationId&&i.target_type==="Organization"&&i.repository_selection==="selected"&&!i.suspended_at&&exactPermissions(i.permissions,accessAppPermissions)&&/^[1-9][0-9]*$/.test(String(i.id)),"Access App must be installed on selected repositories in the exact organization");
 return String(i.id);
}
export async function createAccessBroker({clientId,pem,organizationId,appId,targets,fetcher=fetch}){
 check(/^[A-Za-z0-9.]+$/.test(clientId??"")&&/^[1-9][0-9]*$/.test(appId??"")&&typeof pem==="string"&&pem.includes("PRIVATE KEY-----"),"Missing access App configuration");
 check(targets.length>0&&targets.length<=100&&targets.every(r=>r.name!=="aio-workspace-config")&&new Set(targets.map(r=>r.id)).size===targets.length,"Exact registered target selection required (maximum 100)");
 const jwt=()=>{const now=Math.floor(Date.now()/1000),message=b64({alg:"RS256",typ:"JWT"})+"."+b64({iat:now-60,exp:now+480,iss:clientId}),s=createSign("RSA-SHA256");s.update(message);s.end();return message+"."+s.sign(pem,"base64url")};
 const request=async(path,token,method="GET",body)=>{
  const r=await fetcher("https://api.github.com"+path,{method,headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28",...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:"error",signal:AbortSignal.timeout(30000)});
  check(r.ok,"Access App request failed (HTTP "+r.status+")");return r.status===204?null:r.json();
 };
 const app=await request("/app",jwt());
 if(app.public===undefined){
  check(/^[a-z0-9-]+$/.test(app.slug??""),"Invalid App slug");
  const r=await fetcher("https://api.github.com/apps/"+app.slug,{redirect:"error",signal:AbortSignal.timeout(15000)});
  check(r.status===404,"Private Access App not verified");
 }
 const installationId=verifyAccessApp(app,await request("/app/installations?per_page=100",jwt()),organizationId,appId),issued=new Set();
 const revoke=async token=>{await request("/installation/token",token,"DELETE");issued.delete(token)};
 // The one unscoped token is read-only to prove the complete installation selection.
 const mint=async(permissions,repositories)=>{
  const wanted={metadata:"read",...permissions};
  check(Object.entries(wanted).every(([k,v])=>accessAppPermissions[k]===v||accessAppPermissions[k]==="write"&&v==="read"),"Access permission escalation blocked");
  if(!repositories)check(wanted.members==="read"&&wanted.administration==="read","Unscoped token must be read-only");
  else check(repositories.length>0&&repositories.every(r=>targets.some(t=>t.id===r.id&&t.nodeId===r.nodeId)),"Unregistered repository token scope");
  if(wanted.administration==="write")check(repositories?.length===1,"Repository administration write must be single-target");
  const res=await request("/app/installations/"+installationId+"/access_tokens",jwt(),"POST",{permissions:wanted,...(repositories?{repository_ids:repositories.map(x=>Number(x.id))}:{})});
  check(typeof res.token==="string"&&res.token.length>0,"Installation token missing");issued.add(res.token);
  try{
   check(exactPermissions(res.permissions,wanted),"Minted access token permissions mismatch");
   // This endpoint has a 100 item cap. Refuse incomplete inventory rather than infer access.
   const actual=await request("/installation/repositories?per_page=100",res.token),expected=repositories??targets;
   check(actual.total_count===expected.length&&actual.repositories?.length===expected.length&&expected.every(t=>actual.repositories.some(r=>String(r.id)===t.id&&r.node_id===t.nodeId&&r.name===t.name&&r.private===true&&String(r.owner?.id)===organizationId)),"Access App repository scope mismatch; config and unrelated repositories must be excluded");
   return res.token;
  }catch(e){await revoke(res.token);throw e}
 };
 return {mint,revoke,close:async()=>{let failed=false;for(const t of [...issued])try{await revoke(t)}catch{failed=true}if(failed)throw Error("Access token revocation incomplete; inspect installation")}};
}
