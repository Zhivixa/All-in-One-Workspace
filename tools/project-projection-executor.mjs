// Fixed-operation reconciliation. No arbitrary query or credential handling in this module.
const check=(v,m)=>{if(!v)throw Error(m)};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function projectionDelta(snapshot){
 const {plan,item}=snapshot;
 check(plan&&plan.mode==="REGISTRY_PROJECT_PROJECTION_PLAN_ONLY"&&plan.issueNodeId,"Native issue identity required");
 if(item){
  check(item.id&&item.projectId===plan.projectId&&item.issueNodeId===plan.issueNodeId&&!item.archived,"Wrong or archived Project membership");
  check(plan.desiredProduct||item.product==null,"Existing Product value without canonical label; manual review required");
 }
 const fields=[{fieldName:"Status",...plan.desiredStatus},...(plan.desiredProduct?[{fieldName:"Product",...plan.desiredProduct}]:[])];
 return {add:!item,fields:fields.filter(f=>!item||item[f.fieldName.toLowerCase()]!==f.optionId)};
}
function identity(s){return {actor:s.actor,registrySha:s.registrySha,projectId:s.plan.projectId,issueId:s.plan.issueId,issueNodeId:s.plan.issueNodeId,issueVersion:s.issueVersion,labels:s.labels,desiredStatus:s.plan.desiredStatus,desiredProduct:s.plan.desiredProduct??null}}
export async function reconcileProjection(preview,adapter){
 const baseline=identity(preview);
 const read=async()=>{const s=await adapter.read();check(equal(identity(s),baseline),"Issue, actor, registry or target changed; stop and reconcile");projectionDelta(s);return s};
 let s=await read();
 check(equal(s.item,preview.item),"Project item changed after preview");
 const changes=[];
 if(!s.item){
  await adapter.add(s.plan.projectId,s.plan.issueNodeId); // no blind retries; ambiguous outcomes stop
  s=await read();check(s.item,"Membership not verified");
  changes.push("MEMBERSHIP_ADDED");
 }
 const itemId=s.item.id;
 for(const name of ["Status","Product"]){
  const old=s.item;s=await read();check(equal(s.item,old)&&s.item.id===itemId,"Project item changed during reconciliation");
  const field=projectionDelta(s).fields.find(f=>f.fieldName===name);
  if(!field)continue;
  await adapter.set(s.plan.projectId,itemId,field.fieldId,field.optionId);
  const after=await read();check(after.item?.id===itemId&&after.item[name.toLowerCase()]===field.optionId,"Field write not verified");
  const other=name==="Status"?"product":"status";
  check(after.item[other]===s.item[other],"Other canonical field changed during reconciliation");
  s=after;changes.push(name.toUpperCase()+"_UPDATED");
 }
 const last=await read();check(equal(last.item,s.item)&&last.item.id===itemId&&!projectionDelta(last).add&&!projectionDelta(last).fields.length,"Final projection verification failed");
 return {status:"VERIFIED",itemId,changes};
}
