// Reversible, versioned audit-only upgrade for the original sandbox installation.
import {workItemAudit,repositoryPolicyAssets} from "../installer/bootstrap.mjs";
import * as canonical from "./canonical-policy.mjs";
import {migrationPlan} from "./additive-label-migration.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
export const auditPath=".github/workflows/aio-audit-work-item.yml";
export const legacySource="c1b57956db1480dfbcfd033e6fd06316d710d810";
export function auditUpgradePlan(context,audits,restore=false){
 const labels=migrationPlan(context);
 check(context.registry.sourceCommit===legacySource,"Only the original legacy installation is supported");
 check(labels.missing===0&&!labels.blockers.length,"Finish additive label migration first");
 check(Array.isArray(audits)&&audits.length===labels.repositories.length&&new Set(audits.map(x=>x.key)).size===audits.length,"Incomplete audit inventory");
 const {master,blueprint,policy,company}=context;
 const plan={master,blueprint,company,canonical:{module:canonical,policy}};
 const repositories=labels.repositories.map(r=>{
  const def=company.repositories.find(x=>x.key===r.key),role=blueprint.repositoryRoles.find(x=>x.key===def.role),a=audits.find(x=>x.key===r.key);
  check(a&&a.id===r.id&&typeof a.head==="string"&&typeof a.sha==="string"&&typeof a.content==="string"&&typeof a.active==="boolean","Audit identity or inventory missing");
  const old=workItemAudit(master,role,company.products.filter(p=>p.repositoryKeys.includes(r.key)));
  const next=repositoryPolicyAssets(plan,role,def).audit;
  const state=a.content===old?"LEGACY":a.content===next?"CANONICAL":"UNKNOWN";
  const desired=restore?old:next;
  const decision=state==="UNKNOWN"?"BLOCK_UNKNOWN_CONTENT":a.content===desired?"NO_CHANGE":a.active?"BLOCK_ACTIVE_RUN":"REPLACE_EXACT_AUDIT";
  return {key:r.key,id:r.id,name:r.name,head:a.head,sha:a.sha,state,active:a.active,decision,desired};
 });
 return {schemaVersion:1,version:"canonical-audit-v1",mode:restore?"RESTORE_LEGACY":"UPGRADE",identity:labels.identity,inventory:labels.repositories.map(r=>({key:r.key,current:r.current,issues:r.issues})),repositories,ready:repositories.filter(r=>r.decision==="REPLACE_EXACT_AUDIT").length,blocked:repositories.filter(r=>r.decision.startsWith("BLOCK")).length};
}
export async function executeAuditUpgrade(preview,adapter){
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const expected=structuredClone(preview);
 const receipts=[];
 check(!expected.repositories.some(r=>r.decision==="BLOCK_UNKNOWN_CONTENT"),"Unrecognized workflow content; manual review required");
 check(eq(await adapter.read(),expected),"Audit plan changed before execution");
 for(const r of preview.repositories.filter(x=>x.decision==="REPLACE_EXACT_AUDIT")){
  check(eq(await adapter.read(r.key),expected),"Audit plan changed; stop and reconcile");
  const receipt=await adapter.replace(r);
  check(receipt&&typeof receipt.head==="string"&&typeof receipt.sha==="string"&&receipt.head!==r.head&&receipt.sha!==r.sha,"Invalid audit write receipt");
  const e=expected.repositories.find(x=>x.key===r.key);
  e.head=receipt.head;e.sha=receipt.sha;e.state=preview.mode==="RESTORE_LEGACY"?"LEGACY":"CANONICAL";e.decision="NO_CHANGE";expected.ready--;
  check(eq(await adapter.read(r.key),expected),"Audit readback mismatch; stop and reconcile");
  receipts.push({repositoryId:r.id,key:r.key,before:r.sha,after:receipt.sha,commit:receipt.head});
 }
 check(eq(await adapter.read(),expected),"Final audit inventory changed; refresh");
 return {status:expected.blocked?"PARTIAL_VERIFIED":"VERIFIED",version:preview.version,mode:preview.mode,changed:receipts.length,blocked:expected.blocked,receipts};
}
