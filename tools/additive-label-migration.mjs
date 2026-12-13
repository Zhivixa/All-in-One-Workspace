// Versioned additive label migration; existing metadata and legacy labels are preserved.
import {labelsFor,labelDelta,auditRules,auditSnapshot} from "./canonical-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const normalize=xs=>xs.map(x=>({id:String(x.id),name:x.name,color:x.color.toLowerCase(),description:x.description??null})).sort((a,b)=>a.name.localeCompare(b.name));
export function migrationPlan(context){
 const {master,blueprint,policy,company,registry,inventory,identity}=context;
 check(registry.schemaVersion===1&&registry.organizationId===identity.organizationId&&registry.bootstrapId===identity.bootstrapId&&registry.sourceCommit===identity.sourceCommit&&registry.prefix==="aio-poc-"&&typeof identity.configCommit==="string"&&typeof identity.registrySha==="string"&&typeof identity.actor==="string","Installation identity mismatch");
 check(master.templateVersion===blueprint.templateVersion&&company.templateVersion===master.templateVersion&&policy.compatibleTemplateVersion===master.templateVersion,"Policy version mismatch");
 const defs=company.repositories.filter(r=>r.role!=="company-config");
 check(defs.length===Object.keys(registry.repositories).length&&inventory.length===defs.length,"Incomplete managed inventory");
 check(new Set(inventory.map(x=>x.id)).size===inventory.length,"Duplicate inventory identity");
 const repositories=defs.map(d=>{
  const b=registry.repositories[d.key],r=inventory.find(x=>x.key===d.key),role=blueprint.repositoryRoles.find(x=>x.key===d.role);
  check(b&&r&&role&&b.id===r.id&&b.nodeId===r.nodeId&&b.role===d.role&&b.name===registry.prefix+d.name&&b.name===r.name&&r.ownerId===identity.organizationId&&r.private===true&&r.complete===true,"Repository identity or inventory mismatch: "+d.key);
  const current=normalize(r.labels);
  check(current.every(x=>/^[1-9][0-9]*$/.test(x.id))&&new Set(current.map(x=>x.id)).size===current.length,"Invalid label identity");
  const desired=labelsFor(master,company,role,d.key,policy).map(x=>({...x,color:x.color.toLowerCase()}));
  const delta=labelDelta(current,desired);
  const issues=r.issues.map(i=>{
   check(!i.pull_request&&/^\[AIO-AC-[0-9]+\]/.test(i.title??"")&&/^Synthetic acceptance fixture/.test(i.body??""),"Non-synthetic issue requires review: "+d.key);
   auditSnapshot(i,auditRules(master,company,role,d.key,policy));
   return {id:String(i.id),updatedAt:i.updated_at,state:i.state,labels:i.labels.map(l=>l.name).sort()};
  }).sort((a,b)=>a.id.localeCompare(b.id));
  const blockers=desired.filter(x=>current.some(y=>y.name.toLowerCase()===x.name.toLowerCase()&&y.name!==x.name)).map(x=>"Canonical label case collision: "+x.name);
  return {key:d.key,id:b.id,nodeId:b.nodeId,name:b.name,current,issues,add:delta.add,review:delta.review,blockers};
 });
 return {schemaVersion:1,migrationVersion:"canonical-labels-additive-v1",policyVersion:policy.policyVersion,identity,repositories,missing:repositories.reduce((n,r)=>n+r.add.length,0),blockers:repositories.flatMap(r=>r.blockers.map(b=>r.key+": "+b))};
}
export async function applyAdditiveMigration(preview,adapter){
 check(!preview.blockers.length,"Migration blocked");
 let expected=structuredClone(preview);
 const receipts=[];
 const read=async(key)=>{const p=await adapter.read(key);check(eq(p,expected),"Live migration inventory changed; stop and reconcile");return p};
 await read();
 for(const r of preview.repositories)for(const label of r.add){
  await read(r.key);
  // No automatic retry after ambiguous write.
  const result=await adapter.create(r,label);
  check(result&&/^[1-9][0-9]*$/.test(String(result.id))&&result.name===label.name&&result.color.toLowerCase()===label.color&&result.description===label.description,"Invalid create receipt; reconcile live state");
  const next=await adapter.read(r.key),er=expected.repositories.find(x=>x.id===r.id);
  er.current=normalize([...er.current,result]);
  er.add=er.add.filter(x=>x.name!==label.name);expected.missing--;
  // Review remains unchanged because only a missing canonical label was added.
  check(eq(next,expected),"Post-write inventory mismatch; stop and reconcile");
  receipts.push({repositoryId:r.id,labelId:String(result.id),name:label.name});
 }
 await read();check(expected.missing===0,"Migration incomplete");
 return {status:"VERIFIED",migrationVersion:preview.migrationVersion,created:receipts.length,receipts,remainingMetadataReviews:expected.repositories.reduce((n,r)=>n+r.review.length,0),deletions:0,updates:0};
}
