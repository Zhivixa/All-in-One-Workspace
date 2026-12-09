import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {planProduct} from "./product-planner.mjs";
import {bindProductPlan} from "./product-bindings.mjs";
import {planLabelMigration} from "./label-migration-plan.mjs";
import {reportWorkItems} from "./work-item-report.mjs";
import {planProjectProjection} from "./project-projection-plan.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const t=read("../config/product-template.json"),b=read("../config/company-blueprint.json"),m=read("../config/workspace-template.json"),c=read("../examples/company.example.json"),rules=read("../config/business-rules.json");
const request={key:"example-new-service",name:"Example New Service",type:"service",components:Object.fromEntries(t.components.map(x=>[x.key,x.key==="customer-support"||x.key==="documentation"])),resources:{"customer-support":{repositories:{"customer-support":"customer-support"},projects:{support:"support"}},"documentation":{repositories:{documentation:"documentation"}}}};
const plan=planProduct(t,b,c,request);
const target={organizationId:"123",bootstrapId:"456",sourceCommit:"example-source",prefix:"aio-poc-"};
const registry={schemaVersion:1,...target,repositories:{"customer-support":{id:"789",nodeId:"R_support",name:"aio-poc-customer-support",role:"customer-support"},documentation:{id:"790",nodeId:"R_docs",name:"aio-poc-documentation",role:"documentation"}},projects:{support:{id:"PVT_support",title:"aio-poc-Customer Support",repositoryNodeIds:["R_support"],fields:[{id:"field-product",name:"Product",dataType:"SINGLE_SELECT",options:[{id:"old",name:"Sample Product"}]}]}}};
const clone=x=>structuredClone(x),bind=(r=registry,t=target)=>bindProductPlan(plan,c,r,t);
const rows=[{id:"1",repositoryKey:"software",state:"closed",labels:["workflow:software","stage:done","type:task","product:sample-product"]},{id:"2",repositoryKey:"support",state:"open",labels:["workflow:support","stage:new","type:support-ticket"]}];
const scope={repositoryKeys:["software","support"],complete:false};
const report=(r=rows,s=scope)=>reportWorkItems(r,s);
const diff=planLabelMigration(m,b,rules,c);
const tests=[
["registry scope and three explicit resource bindings",()=>{const p=bind();assert.equal(p.bindings.length,3);assert.ok(p.bindings.every(x=>x.verification==="REGISTRY_ONLY"));assert.equal(p.canApply,false)}],
["new Product field option requires review",()=>assert.ok(bind().pending.some(x=>x.decision==="REVIEW_PRODUCT_OPTION"&&x.retainExistingOptions))],
["missing project link requires review",()=>{const x=clone(registry);x.projects.support.repositoryNodeIds=[];assert.ok(bind(x).pending.some(a=>a.decision==="REVIEW_PROJECT_LINK"&&a.restricted))}],
["target identity mismatch rejected",()=>assert.throws(()=>bind(registry,{...target,organizationId:"999"}))],
["missing receipt rejected",()=>{const x=clone(registry);delete x.repositories.documentation;assert.throws(()=>bind(x))}],
["repository drift rejected",()=>{const x=clone(registry);x.repositories.documentation.name="other";assert.throws(()=>bind(x))}],
["project drift rejected",()=>{const x=clone(registry);x.projects.support.title="other";assert.throws(()=>bind(x))}],
["support migration includes product and support labels",()=>{const x=diff.repositories.find(r=>r.key==="customer-support");assert.ok(x.addCandidates.includes("product:sample-product"));assert.ok(x.addCandidates.includes("support-level:level-1-support"));assert.equal(diff.canApply,false)}],
["software migration retains legacy extras for review",()=>{const x=diff.repositories.find(r=>r.key==="sample-software");assert.ok(x.retainAndReview.includes("type:epic"));assert.ok(x.addCandidates.includes("type:milestone"))}],
["report counts and partial scope",()=>{const x=report();assert.equal(x.uniqueIssues,2);assert.equal(x.counts.open,1);assert.equal(x.counts.closed,1);assert.equal(x.coverage,"PARTIAL_OR_UNVERIFIED")}],
["report deduplicates identical snapshots",()=>assert.equal(report([...rows,rows[0]]).uniqueIssues,2)],
["conflicting snapshot rejected",()=>assert.throws(()=>report([...rows,{...rows[0],state:"open"}]))],
["out-of-scope row rejected",()=>assert.throws(()=>report([...rows,{...rows[0],id:"3",repositoryKey:"foreign"}]))],
["invalid classification counted separately",()=>assert.equal(report([...rows,{...rows[0],id:"3",labels:[]}]).counts.invalid,1)],
["report counts safely named labels",()=>assert.equal(report([{...rows[0],labels:["workflow:constructor","stage:done","type:task"]}]).byWorkflow.constructor,1)]
];
const projectionRegistry={schemaVersion:1,...target,repositories:{"sample-software":{id:"99",nodeId:"R_software",name:"aio-poc-sample-software",role:"software"}},projects:{software:{id:"PVT_software",title:"aio-poc-Software Development",repositoryNodeIds:["R_software"],fields:[{name:"Status",id:"status-field",dataType:"SINGLE_SELECT",options:[{name:"Done",id:"done-option"}]},{name:"Product",id:"product-field",dataType:"SINGLE_SELECT",options:[{name:"Sample Product",id:"product-option"}]}]}}};
const input={...target,repositoryKey:"sample-software",projectKey:"software",repositoryId:"99",issue:{id:"7",repositoryId:"99",state:"closed",labels:rows[0].labels}};
const project=(r=projectionRegistry,i=input)=>planProjectProjection(m,b,rules,c,r,i);
tests.push(
 ["canonical status and Product option resolved",()=>{const p=project();assert.equal(p.desiredStatus.name,"Done");assert.equal(p.desiredProduct.name,"Sample Product");assert.equal(p.canApply,false);assert.ok(p.pending.includes("RESOLVE_NATIVE_ISSUE_NODE_ID"))}],
 ["wrong organization rejects projection",()=>assert.throws(()=>project(projectionRegistry,{...input,organizationId:"999"}))],
 ["unlinked repository rejected",()=>{const r=clone(projectionRegistry);r.projects.software.repositoryNodeIds=[];assert.throws(()=>project(r))}],
 ["native state drift rejected",()=>assert.throws(()=>project(projectionRegistry,{...input,issue:{...input.issue,state:"open"}}))],
 ["missing status option rejected",()=>{const r=clone(projectionRegistry);r.projects.software.fields[0].options=[];assert.throws(()=>project(r))}],
 ["legacy unapproved type rejected",()=>assert.throws(()=>project(projectionRegistry,{...input,issue:{...input.issue,labels:["workflow:software","stage:done","type:epic","product:sample-product"]}}))],
 ["reporting project not used as canonical status",()=>assert.throws(()=>project(projectionRegistry,{...input,projectKey:"portfolio"}))]
);
for(const [name,test] of tests){test();console.log("PASS "+name)}
console.log(tests.length+" Phase 1 planning and reporting checks passed");
