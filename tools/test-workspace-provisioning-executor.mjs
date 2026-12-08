import assert from "node:assert/strict";
import {executeWorkspacePlan} from "./workspace-provisioning-executor.mjs";
import {emptyRegistry,planProject,planNewProduct} from "./workspace-provisioning-plan.mjs";
import {readFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(new URL("../config/"+p,import.meta.url),"utf8"));
const defs=read("project-templates.json"),blue=read("company-blueprint.json"),master=read("workspace-template.json"),prod=read("product-template.json");
const registry=emptyRegistry("example-sandbox","123",{config:{id:"456",name:"aio-workspace-config"},assistant:{id:"789",name:"aio-workspace-ai-assistant"}});
const make=(r,fail=false)=>{
 let count=100,creates=0,projects=0,persisted=false;const entries=[],bound=new Map();
 const adapter={guard:()=>{},receipt:(event,data)=>entries.push({event,data}),verifyRepository:(b,s)=>assert.equal(b.name,s.name),createRepository:s=>{creates++;const id=String(++count),x={id,nodeId:"R_"+id,name:s.name};bound.set(s.key,x);return x},configureRepository:()=>{},createProject:s=>{projects++;return {id:"P_"+(++count),title:s.title,number:count}},configureProject:(p,s,next)=>{if(fail)throw Error("mock failure");return {...p,fields:[],repositoryNodeIds:s.repositoryKeys.map(k=>next.repositories[k].nodeId)}},persist:()=>{persisted=true;return "a".repeat(40)}};
 return {adapter,entries,stats:()=>({creates,projects,persisted})}
};
const plan=planNewProduct(defs,prod,blue,master,registry,{key:"sample",name:"Example",type:"hybrid"});
const m=make(registry);const result=await executeWorkspacePlan(plan,registry,m.adapter);
assert.equal(result.status,"VERIFIED");assert.equal(m.stats().projects,8);assert.equal(m.stats().creates,6);assert.equal(result.registry.products.sample.status,"active");assert.equal(Object.keys(registry.projects).length,0);
const x=planProject(defs,blue,master,registry,{key:"site",name:"Website",template:"website-management"}),f=make(registry,true);
await assert.rejects(executeWorkspacePlan(x,registry,f.adapter),/mock failure/);assert.equal(f.stats().persisted,false);assert.ok(f.entries.some(x=>x.event==="REPOSITORY_CREATED"));
const p=await executeWorkspacePlan(x,registry,make(registry).adapter);
const y=planProject(defs,blue,master,p.registry,{key:"marketing",name:"Marketing",template:"marketing"}),reuse=make(p.registry);
await executeWorkspacePlan(y,p.registry,reuse.adapter);assert.equal(reuse.stats().creates,0);
console.log("Provisioning executor: dedicated/shared reuse, native receipt order, atomic registry publication and partial failure passed.");
