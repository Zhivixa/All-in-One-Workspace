import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {migrationPlan,applyAdditiveMigration} from "./additive-label-migration.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const master=read("../config/workspace-template.json"),blueprint=read("../config/company-blueprint.json"),policy=read("../config/business-rules.json"),company=read("../examples/company.example.json");
const identity={organizationId:"123",bootstrapId:"456",sourceCommit:"source",configCommit:"head",registrySha:"receipt",actor:"77"};
const defs=company.repositories.filter(r=>r.role!=="company-config");
const registry={schemaVersion:1,organizationId:"123",bootstrapId:"456",sourceCommit:"source",prefix:"aio-poc-",repositories:Object.fromEntries(defs.map((r,i)=>[r.key,{id:String(i+100),nodeId:"R_"+i,name:"aio-poc-"+r.name,role:r.role}]))};
const inventory=defs.map(r=>({key:r.key,...registry.repositories[r.key],ownerId:"123",private:true,complete:true,labels:[],issues:[]}));
const software=inventory.find(r=>r.key==="sample-software");
software.labels=[{id:99,name:"type:task",color:"000000",description:"legacy metadata"},{id:98,name:"type:epic",color:"000000",description:"legacy type"}];
software.issues=[{id:1,title:"[AIO-AC-001] Fixture",body:"Synthetic acceptance fixture",state:"closed",updated_at:"test",labels:["workflow:software","stage:done","type:task","product:sample-product"].map(name=>({name}))}];
const ctx={master,blueprint,policy,company,registry,identity,inventory};
const clone=x=>structuredClone(x);
const plan=(c=ctx)=>migrationPlan(c);
function mock(c=ctx){
 const live=clone(c);let id=1000;const calls=[];
 return {calls,read:async()=>plan(live),create:async(r,label)=>{const x={id:id++,...label};live.inventory.find(y=>y.key===r.key).labels.push(x);calls.push(x.name);return x},alter:f=>f(live)};
}
const tests=[
 ["exact missing additions and existing metadata preserved",()=>{const p=plan(),r=p.repositories.find(r=>r.key==="sample-software");assert.ok(r.add.some(l=>l.name==="type:milestone"));assert.ok(!r.add.some(l=>l.name==="type:task"||l.name==="type:epic"));assert.ok(r.review.some(l=>l.name==="type:task"));assert.ok(r.review.some(l=>l.name==="type:epic"));assert.equal(p.blockers.length,0)}],
 ["foreign owner refused",()=>{const c=clone(ctx);c.inventory[0].ownerId="999";assert.throws(()=>plan(c))}],
 ["wrong repository ID refused",()=>{const c=clone(ctx);c.inventory[0].id="999";assert.throws(()=>plan(c))}],
 ["incomplete inventory refused",()=>{const c=clone(ctx);c.inventory.pop();assert.throws(()=>plan(c))}],
 ["non-synthetic issue refused",()=>{const c=clone(ctx);c.inventory.find(x=>x.key==="sample-software").issues[0].title="Real issue";assert.throws(()=>plan(c))}],
 ["legacy classification on issue refused",()=>{const c=clone(ctx);c.inventory.find(x=>x.key==="sample-software").issues[0].labels[2].name="type:epic";assert.throws(()=>plan(c))}],
 ["case collision blocks writes",async()=>{const c=clone(ctx);c.inventory.find(x=>x.key==="sample-software").labels[0].name="Type:Task";const p=plan(c),a=mock(c);assert.equal(p.blockers.length,1);await assert.rejects(()=>applyAdditiveMigration(p,a));assert.equal(a.calls.length,0)}],
 ["additive apply and repeat zero writes",async()=>{const a=mock(),p=plan();const result=await applyAdditiveMigration(p,a);assert.equal(result.created,p.missing);assert.equal(result.deletions,0);assert.equal(result.updates,0);const second=await a.read();assert.equal(second.missing,0);assert.equal((await applyAdditiveMigration(second,a)).created,0);assert.equal(a.calls.length,p.missing);assert.equal(second.repositories.find(r=>r.key==="sample-software").current.find(l=>l.id==="99").description,"legacy metadata")}],
 ["stale preview rejected before create",async()=>{const a=mock();a.alter(c=>c.inventory[0].labels.push({id:999,name:"unrelated",color:"000000",description:null}));await assert.rejects(()=>applyAdditiveMigration(plan(),a));assert.equal(a.calls.length,0)}],
 ["ambiguous create not retried",async()=>{const a=mock(),create=a.create;a.create=async(...args)=>{await create(...args);throw Error("timeout")};await assert.rejects(()=>applyAdditiveMigration(plan(),a));assert.equal(a.calls.length,1)}],
 ["bad receipt stops before next write",async()=>{const a=mock(),create=a.create;a.create=async(...args)=>({...await create(...args),name:"wrong"});await assert.rejects(()=>applyAdditiveMigration(plan(),a));assert.equal(a.calls.length,1)}],
 ["unexpected post-write drift stops",async()=>{const a=mock(),create=a.create;a.create=async(...args)=>{const r=await create(...args);a.alter(c=>c.inventory[0].labels.push({id:999,name:"unrelated",color:"000000",description:null}));return r};await assert.rejects(()=>applyAdditiveMigration(plan(),a));assert.equal(a.calls.length,1)}]
];
for(const [name,test] of tests){await test();console.log("PASS "+name)}
console.log(tests.length+" additive migration checks passed");
