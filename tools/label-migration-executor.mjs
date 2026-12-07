import {labelDelta} from "./canonical-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
const normalize=x=>({id:String(x.id),name:x.name,color:x.color.toLowerCase(),description:x.description??null});
const ordered=a=>a.map(normalize).sort((a,b)=>a.name.localeCompare(b.name));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function migrationPlan(snapshot){
 check(snapshot?.identity&&Array.isArray(snapshot.repositories),"Incomplete migration snapshot");
 const seen=new Set();
 return {identity:snapshot.identity,repositories:snapshot.repositories.map(r=>{
  check(r.id&&r.key&&!seen.has(r.id),"Duplicate or invalid repository identity");seen.add(r.id);
  const labels=ordered(r.labels);
  check(labels.every(l=>/^[1-9][0-9]*$/.test(l.id)),"Missing native label identity");
  check(r.desired.every(l=>typeof l.name==="string"&&/^[a-f0-9]{6}$/i.test(l.color)),"Invalid desired label");
  const d=labelDelta(labels,r.desired);
  return {key:r.key,id:r.id,name:r.name,labels,desired:r.desired,add:d.add,review:d.review};
 })};
}
export async function applyAdditiveMigration(preview,adapter){
 const fresh=migrationPlan(await adapter.read());
 check(eq(fresh,preview),"Migration plan changed; review again");
 const created=[];
 for(const r of preview.repositories){
  let expected=r.labels;
  for(const label of r.add){
   const before=await adapter.readRepository(r);
   check(eq(ordered(before),expected),"Repository label inventory changed");
   const receipt=await adapter.create(r,label);
   const added=normalize(receipt);
   check(/^[1-9][0-9]*$/.test(added.id)&&added.name===label.name&&added.color===label.color.toLowerCase()&&added.description===label.description,"Unexpected create receipt");
   expected=ordered([...expected,added]);
   const after=ordered(await adapter.readRepository(r));
   check(eq(after,expected),"Label creation readback mismatch");
   created.push({repositoryKey:r.key,id:added.id,name:added.name});
  }
 }
 const final=migrationPlan(await adapter.read());
 check(eq(final.identity,preview.identity)&&final.repositories.length===preview.repositories.length,"Target changed during migration");
 for(const r of final.repositories){
  const old=preview.repositories.find(x=>x.id===r.id);
  check(old&&eq(old.desired,r.desired)&&!r.add.length&&old.labels.every(l=>r.labels.some(n=>eq(n,l)))&&r.labels.length===old.labels.length+old.add.length,"Final inventory mismatch");
  for(const x of created.filter(x=>x.repositoryKey===r.key))check(r.labels.some(l=>l.id===x.id&&l.name===x.name),"Created label missing");
 }
 return {status:"VERIFIED_ADDITIVE_LABELS",created,remainingMetadataAndLegacyReview:final.repositories.reduce((n,r)=>n+r.review.length,0)};
}
