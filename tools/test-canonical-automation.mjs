import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import * as canonical from "./canonical-policy.mjs";
import {repositoryPolicyAssets,workItemAudit} from "../installer/bootstrap.mjs";
import {projectionDelta,reconcileProjection} from "./project-projection-executor.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const master=read("../config/workspace-template.json"),blueprint=read("../config/company-blueprint.json"),company=read("../examples/company.example.json"),policy=read("../config/business-rules.json");
const role=k=>blueprint.repositoryRoles.find(r=>r.key===k),repo=k=>company.repositories.find(r=>r.key===k);
const plan={master,blueprint,company,canonical:{module:canonical,policy}};
const assets=k=>repositoryPolicyAssets(plan,role(repo(k).role),repo(k));
const rules=k=>canonical.auditRules(master,company,role(repo(k).role),k,policy);
const issue={state:"closed",labels:["workflow:software","stage:done","type:task","product:sample-product"]};
const support={state:"closed",labels:["workflow:support","stage:closed","type:support-ticket","product:second-product","support-level:level-1-support","communication-channel:email"]};
const snapshot={actor:"123",registrySha:"receipt",issueVersion:"v1",labels:[...issue.labels],plan:{mode:"REGISTRY_PROJECT_PROJECTION_PLAN_ONLY",projectId:"P",issueId:"1",issueNodeId:"I",desiredStatus:{fieldId:"S",optionId:"done",name:"Done"},desiredProduct:{fieldId:"D",optionId:"product",name:"Sample Product"}},item:null};
function mock(initial=snapshot){
 let s=structuredClone(initial);const calls=[];
 return {calls,read:async()=>structuredClone(s),add:async(p,i)=>{calls.push("add");s.item={id:"item",projectId:p,issueNodeId:i,archived:false,status:null,product:null}},set:async(p,i,f,o)=>{calls.push(f);assert.equal(s.item.id,i);s.item[f==="S"?"status":"product"]=o},alter:f=>f(s)};
}
const tests=[
 ["software types match policy",()=>{const names=assets("sample-software").labels.map(x=>x.name);assert.ok(names.includes("type:milestone"));assert.ok(!names.includes("type:epic"))}],
 ["support product and select fields",()=>{const names=assets("customer-support").labels.map(x=>x.name);assert.ok(names.includes("product:sample-product"));assert.ok(names.includes("support-level:level-1-support"));assert.ok(names.includes("communication-channel:email"))}],
 ["every managed role uses common inventory",()=>{for(const r of company.repositories.filter(r=>r.role!=="company-config"))assert.deepEqual(assets(r.key).labels.map(x=>x.name),canonical.labelsFor(master,company,role(r.role),r.key,policy).map(x=>x.name))}],
 ["invalid policy rejected",()=>assert.throws(()=>canonical.labelsFor(master,company,role("software"),"sample-software",{...policy,roleAllowedTypes:{software:["Unknown"]}}))],
 ["legacy pinned audit preserved",()=>{const r=repo("sample-software"),rr=role(r.role),products=company.products.filter(p=>p.repositoryKeys.includes(r.key));assert.equal(repositoryPolicyAssets({master,blueprint,company},rr,r).audit,workItemAudit(master,rr,products))}],
 ["canonical snapshot accepts valid support product",()=>assert.equal(canonical.auditSnapshot(support,rules("customer-support")),true)],
 ["reject legacy software epic",()=>assert.throws(()=>canonical.auditSnapshot({...issue,labels:issue.labels.map(l=>l==="type:task"?"type:epic":l)},rules("sample-software")))],
 ["reject duplicate support level",()=>assert.throws(()=>canonical.auditSnapshot({...support,labels:[...support.labels,"support-level:level-2-engineering"]},rules("customer-support")))],
 ["reject unknown product",()=>assert.throws(()=>canonical.auditSnapshot({...support,labels:support.labels.map(l=>l==="product:second-product"?"product:foreign":l)},rules("customer-support")))],
 ["reject native issue state drift",()=>assert.throws(()=>canonical.auditSnapshot({...issue,state:"open"},rules("sample-software")))],
 ["generated workflow validator executes actual snapshot",()=>{const y=assets("customer-support").audit;assert.ok(y.includes("issues: read"));const code=y.split("node <<'AIO_AUDIT'\n")[1].split("\n          AIO_AUDIT")[0];new Function("require","process","console",code)(()=>({execFileSync:()=>JSON.stringify(support)}),{env:{ISSUE_NUMBER:"1",GITHUB_REPOSITORY:"example-sandbox/support"}},{log:()=>{}})}],
 ["migration retains metadata and legacy extras",()=>{const d=canonical.labelDelta([{name:"type:epic",color:"000000",description:"legacy"},{name:"type:task",color:"000000",description:"legacy"}],assets("sample-software").labels);assert.ok(d.add.some(x=>x.name==="type:milestone"));assert.ok(d.review.some(x=>x.name==="type:epic"));assert.ok(d.review.some(x=>x.name==="type:task"));assert.equal(d.canApply,false)}],
 ["add membership and both fields, then idempotent rerun",async()=>{const a=mock();const out=await reconcileProjection(snapshot,a);assert.equal(out.status,"VERIFIED");assert.deepEqual(a.calls,["add","S","D"]);const before=await a.read();const again=await reconcileProjection(before,a);assert.deepEqual(again.changes,[]);assert.deepEqual(a.calls,["add","S","D"])}],
 ["stale issue prevents any write",async()=>{const a=mock();a.alter(s=>s.issueVersion="v2");await assert.rejects(()=>reconcileProjection(snapshot,a));assert.deepEqual(a.calls,[])}],
 ["unexpected membership after preview blocks",async()=>{const a=mock();await a.add("P","I");await assert.rejects(()=>reconcileProjection(snapshot,a));assert.deepEqual(a.calls,["add"])}],
 ["archived membership rejected",()=>assert.throws(()=>projectionDelta({...snapshot,item:{id:"item",projectId:"P",issueNodeId:"I",archived:true}}))],
 ["missing canonical product does not silently clear existing field",()=>{const x=structuredClone(snapshot);delete x.plan.desiredProduct;x.item={id:"item",projectId:"P",issueNodeId:"I",archived:false,product:"old"};assert.throws(()=>projectionDelta(x))}],
 ["ambiguous write not retried",async()=>{const a=mock();const add=a.add;a.add=async(...args)=>{await add(...args);throw Error("timeout")};await assert.rejects(()=>reconcileProjection(snapshot,a));assert.deepEqual(a.calls,["add"])}],
 ["mismatched readback stops before next field",async()=>{const a=mock();a.set=async(p,i,f,o)=>{a.calls.push(f)};await assert.rejects(()=>reconcileProjection(snapshot,a));assert.deepEqual(a.calls,["add","S"])}]
];
for(const [name,test] of tests){await test();console.log("PASS "+name)}
console.log(tests.length+" canonical automation checks passed");
