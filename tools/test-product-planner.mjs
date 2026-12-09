import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {planProduct} from "./product-planner.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const t=read("../config/product-template.json"),b=read("../config/company-blueprint.json"),c=read("../examples/company.example.json");
const request={key:"new-product",name:"New Product",type:"software"};
const run=(r=request,e=null,company=c)=>planProduct(t,b,company,r,e);
const tests=[
["all four presets",()=>{for(const type of t.productTypes)assert.deepEqual(run({...request,type}).record.components,t.typeDefaults[type])}],
["hybrid enables all components",()=>assert.ok(Object.values(run({...request,type:"hybrid"}).record.components).every(Boolean))],
["every switch can be overridden",()=>{const components=Object.fromEntries(t.components.map(x=>[x.key,false]));assert.deepEqual(run({...request,components}).record.components,components)}],
["no writes",()=>assert.equal(run().canApply,false)],
["product key collision",()=>assert.throws(()=>run({...request,key:"sample-product"}))],
["product name collision",()=>assert.throws(()=>run({...request,name:"sample product"}))],
["invalid switch rejected",()=>assert.throws(()=>run({...request,components:{unknown:true}}))],
["shared role requirements deduplicated",()=>assert.equal(run().operations.filter(x=>x.kind==="repository"&&x.definition==="product-planning").length,1)],
["explicit shared resource reused once",()=>{const p=run({...request,resources:{"product-planning":{repositories:{"product-planning":"sample-product"}},"epic-management":{repositories:{"product-planning":"sample-product"}},"release-management":{repositories:{"product-planning":"sample-product"}}}});assert.deepEqual(p.record.repositoryKeys,["sample-product"]);assert.equal(p.operations.filter(x=>x.key==="sample-product").length,1)}],
["restricted support excluded from product repository links",()=>{const p=run({...request,resources:{"customer-support":{repositories:{"customer-support":"customer-support"},projects:{support:"support"}}}});assert.ok(!p.record.repositoryKeys.includes("customer-support"));assert.ok(p.operations.some(x=>x.restricted&&x.key==="customer-support"))}],
["role mismatch rejected",()=>assert.throws(()=>run({...request,resources:{"software-development":{repositories:{software:"sample-hardware"}}}}))],
["unknown resource rejected",()=>assert.throws(()=>run({...request,resources:{"software-development":{repositories:{software:"missing"}}}}))],
["disabled mapping rejected",()=>assert.throws(()=>run({...request,resources:{"hardware-engineering":{repositories:{hardware:"sample-hardware"}}}}))],
["type change preserves switches and identity",()=>{const old=run().record;const co={...c,products:[...c.products,old]};const p=run({...request,type:"hybrid"},old,co);assert.deepEqual(p.record.components,old.components);assert.equal(p.record.key,old.key)}],
["disable retains data and links",()=>{const old=run({...request,resources:{"software-development":{repositories:{software:"shared-platform"},projects:{software:"software"}}}}).record;const co={...c,products:[...c.products,old]};const p=run({...request,components:{"software-development":false}},old,co);assert.deepEqual(p.record.repositoryKeys,old.repositoryKeys);assert.deepEqual(p.record.projectKeys,old.projectKeys);assert.ok(p.operations.some(x=>x.decision==="REVIEW_DETACHMENT"&&x.retainData))}],
["immutable key rejects edit",()=>{const old=run().record;assert.throws(()=>run({...request,key:"renamed"},old,{...c,products:[...c.products,old]}))}],
["catalog drift rejects edit",()=>{const old=run().record;assert.throws(()=>run(request,old,{...c,products:[...c.products,{...old,repositoryKeys:["shared-platform"]}]}))}]
];
for(const [name,test] of tests){test();console.log("PASS "+name)}
console.log(tests.length+" product planning checks passed");
