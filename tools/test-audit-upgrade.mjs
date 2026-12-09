import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {workItemAudit,repositoryPolicyAssets} from "../installer/bootstrap.mjs";
import * as canonical from "./canonical-policy.mjs";
import {auditUpgradePlan,executeAuditUpgrade,legacySource} from "./audit-upgrade.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const master=read("../config/workspace-template.json"),blueprint=read("../config/company-blueprint.json"),policy=read("../config/business-rules.json"),company=read("../examples/company.example.json");
const identity={organizationId:"123",bootstrapId:"456",sourceCommit:legacySource,configCommit:"head",registrySha:"receipt",actor:"77"};
const defs=company.repositories.filter(r=>r.role!=="company-config");
const registry={schemaVersion:1,organizationId:"123",bootstrapId:"456",sourceCommit:legacySource,prefix:"aio-poc-",repositories:Object.fromEntries(defs.map((r,i)=>[r.key,{id:String(i+100),nodeId:"R_"+i,name:"aio-poc-"+r.name,role:r.role}]))};
const role=d=>blueprint.repositoryRoles.find(r=>r.key===d.role);
let id=1000;
const inventory=defs.map(d=>({key:d.key,...registry.repositories[d.key],ownerId:"123",private:true,complete:true,labels:canonical.labelsFor(master,company,role(d),d.key,policy).map(l=>({id:id++,...l})),issues:[]}));
const ctx={master,blueprint,policy,company,registry,identity,inventory};
const audits=defs.map((d,i)=>({key:d.key,id:registry.repositories[d.key].id,head:"head-"+i,sha:"sha-"+i,content:workItemAudit(master,role(d),company.products.filter(p=>p.repositoryKeys.includes(d.key))),active:d.key==="sample-software"}));
const clone=x=>structuredClone(x);
const plan=(c=ctx,a=audits,restore=false)=>auditUpgradePlan(c,a,restore);
function mock(c=ctx,a=audits,restore=false){
 const live=clone(c),workflows=clone(a),calls=[];
 return {calls,read:async()=>plan(live,workflows,restore),replace:async(r)=>{calls.push(r.key);const x=workflows.find(y=>y.key===r.key);x.content=r.desired;x.head+="-changed";x.sha+="-changed";return {head:x.head,sha:x.sha}},alter:f=>f(live,workflows),workflows};
}
const tests=[
 ["legacy inventory identifies eight eligible and one blocked",()=>{const p=plan();assert.equal(p.ready,8);assert.equal(p.blocked,1);assert.equal(p.repositories.find(r=>r.key==="sample-software").decision,"BLOCK_ACTIVE_RUN")}],
 ["generated canonical workflow equals new installer output",()=>{const p=plan(),d=defs.find(x=>x.key==="customer-support");assert.equal(p.repositories.find(r=>r.key===d.key).desired,repositoryPolicyAssets({master,blueprint,company,canonical:{module:canonical,policy}},role(d),d).audit)}],
 ["missing labels block entire upgrade",()=>{const c=clone(ctx);c.inventory[0].labels.pop();assert.throws(()=>plan(c))}],
 ["wrong original source blocks upgrade",()=>{const c=clone(ctx);c.registry.sourceCommit=c.identity.sourceCommit="different";assert.throws(()=>plan(c))}],
 ["unknown audit content blocks every write",async()=>{const a=clone(audits);a[0].content+="\n# custom";const m=mock(ctx,a);await assert.rejects(()=>executeAuditUpgrade(plan(ctx,a),m));assert.equal(m.calls.length,0)}],
 ["incomplete audit inventory rejected",()=>assert.throws(()=>plan(ctx,audits.slice(1)))],
 ["eight upgrades and no change to blocked repo",async()=>{const m=mock(),p=plan(),out=await executeAuditUpgrade(p,m);assert.equal(out.status,"PARTIAL_VERIFIED");assert.equal(out.changed,8);assert.equal(out.blocked,1);assert.ok(!m.calls.includes("sample-software"));assert.equal((await m.read()).ready,0);assert.equal((await executeAuditUpgrade(await m.read(),m)).changed,0)}],
 ["when active run resolves final repository becomes eligible",async()=>{const m=mock();await executeAuditUpgrade(plan(),m);m.alter((c,a)=>a.find(x=>x.key==="sample-software").active=false);const p=await m.read();assert.equal(p.ready,1);assert.equal((await executeAuditUpgrade(p,m)).status,"VERIFIED")}],
 ["restore exact old audit bytes and retain label inventory",async()=>{const m=mock();await executeAuditUpgrade(plan(),m);const back=mock(ctx,m.workflows,true);const result=await executeAuditUpgrade(await back.read(),back);assert.equal(result.changed,8);assert.equal(result.blocked,0);assert.deepEqual(back.workflows.map(x=>x.content),audits.map(x=>x.content));assert.deepEqual((await back.read()).inventory,plan().inventory)}],
 ["changed label metadata aborts before write",async()=>{const m=mock();m.alter(c=>c.inventory[0].labels[0].description="changed");await assert.rejects(()=>executeAuditUpgrade(plan(),m));assert.equal(m.calls.length,0)}],
 ["unexpected workflow change aborts before write",async()=>{const m=mock();m.alter((c,a)=>a[0].head="other");await assert.rejects(()=>executeAuditUpgrade(plan(),m));assert.equal(m.calls.length,0)}],
 ["ambiguous mutation is not retried",async()=>{const m=mock(),replace=m.replace;m.replace=async r=>{await replace(r);throw Error("timeout")};await assert.rejects(()=>executeAuditUpgrade(plan(),m));assert.equal(m.calls.length,1)}],
 ["bad readback stops after first write",async()=>{const m=mock(),replace=m.replace;m.replace=async r=>{const x=await replace(r);return {...x,sha:"wrong"}};await assert.rejects(()=>executeAuditUpgrade(plan(),m));assert.equal(m.calls.length,1)}]
];
for(const [name,test] of tests){await test();console.log("PASS "+name)}
console.log(tests.length+" audit upgrade checks passed");
