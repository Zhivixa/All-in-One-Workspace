import {appPermissions as expectedPermissions} from "./github-app-manifest.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const exactPermissions=p=>p&&Object.entries(expectedPermissions).every(([k,v])=>p[k]===v)&&Object.entries(p).every(([k,v])=>expectedPermissions[k]===v);
export async function verifyScopedInstallation({installs,orgId,expectedIds,jwt,requester}){
 check(Array.isArray(installs)&&installs.length===1,"Expected exactly one App installation on the approved organization");
 const installation=installs[0];
 check(String(installation.account?.id)===orgId&&["selected","all"].includes(installation.repository_selection)&&!installation.suspended_at&&exactPermissions(installation.permissions),"App installation owner, status, scope mode or permissions mismatch");
 check(Array.isArray(expectedIds)&&expectedIds.length>0&&expectedIds.length<=500&&new Set(expectedIds).size===expectedIds.length&&expectedIds.every(x=>/^[1-9][0-9]*$/.test(x)&&Number.isSafeInteger(Number(x))),"Invalid explicit token repository IDs");
 const token=await requester("/app/installations/"+installation.id+"/access_tokens",jwt,"POST",{repository_ids:expectedIds.map(Number)});
 check(typeof token?.token==="string"&&token.token.length>0,"Scoped installation token unavailable");
 try{
  const available=await requester("/installation/repositories?per_page=100",token.token);
  check(available.total_count===expectedIds.length&&Array.isArray(available.repositories)&&available.repositories.length===expectedIds.length&&expectedIds.every(id=>available.repositories.some(r=>String(r.id)===id&&r.private===true&&String(r.owner?.id)===orgId)),"Scoped token must access exactly the approved repositories");
 }finally{await requester("/installation/token",token.token,"DELETE")}
 return installation.repository_selection;
}
