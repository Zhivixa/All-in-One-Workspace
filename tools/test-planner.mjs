import { readFileSync } from "node:fs";
import { assert, validate, plan } from "./planner.mjs";
const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
function runTests(master,blueprint,company,inventory,registry,policy){
 const clone=x=>JSON.parse(JSON.stringify(x)),results=[];
 function test(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}}
 function rejects(fn,part){let e;try{fn()}catch(x){e=String(x)}assert(e&&e.includes(part),"Expected "+part+"; got "+e)}
 const p=(i=inventory,r=registry,c=company)=>plan(master,blueprint,c,i,r,policy);
 const find=(output,key)=>output.actions.find(a=>a.key===key&&a.kind==="repositories");
 test("Shared repositories and multi-workflow reporting project",()=>{validate(master,blueprint,company);assert(company.projects.find(x=>x.key==="sample-release").profile==="portfolio","Incorrect release profile")});
 test("Incomplete inventory never proposes create",()=>assert(p().actions.every(x=>x.decision==="NOT_VERIFIED"),"Unsafe creation"));
 test("Complete empty inventory proposes 22 resources",()=>{const i=clone(inventory);i.complete=true;assert(p(i).counts.PROPOSE_CREATE===22&&!p(i).canApply,"Wrong count")});
 test("Unbound name collision",()=>{const i=clone(inventory);i.repositories=[{id:"r1",name:"DOCUMENTATION",ownerId:i.organization.id,visibility:"private"}];assert(find(p(i),"documentation").decision==="BLOCKED","Collision missed")});
 test("Bound rename preserves ID",()=>{const i=clone(inventory),r=clone(registry);i.repositories=[{id:"r1",name:"renamed-docs",ownerId:i.organization.id,visibility:"private"}];r.repositories.documentation="r1";assert(find(p(i,r),"documentation").decision==="REVIEW_DRIFT","Rename unsafe")});
 test("Missing bound ID never recreated",()=>{const r=clone(registry);r.repositories.documentation="r1";assert(find(p(inventory,r),"documentation").decision==="BLOCKED","Recreated")});
 test("Foreign owner rejected",()=>{const i=clone(inventory);i.repositories=[{id:"r1",name:"documentation",ownerId:"OTHER",visibility:"private"}];rejects(()=>p(i),"Foreign resource")});
 test("Organization mismatch rejected",()=>{const r=clone(registry);r.organization.id="OTHER";rejects(()=>p(inventory,r),"Organization ID mismatch")});
 test("Duplicate repository name rejected",()=>{const c=clone(company);c.repositories[1].name=c.repositories[0].name.toUpperCase();rejects(()=>p(inventory,registry,c),"Duplicate repository name")});
 test("Unknown product association rejected",()=>{const c=clone(company);c.products[0].repositoryKeys.push("missing");rejects(()=>p(inventory,registry,c),"Unknown product association")});
 test("Restricted support repository excluded from portfolio",()=>{const c=clone(company);c.projects.find(x=>x.key==="portfolio").repositoryKeys.push("customer-support");rejects(()=>p(inventory,registry,c),"workflow/privacy mismatch")});
 test("Public repository rejected",()=>{const c=clone(company);c.repositories[0].visibility="public";rejects(()=>p(inventory,registry,c),"Only private")});
 test("No customer contact fields in project profiles",()=>assert(blueprint.projectProfiles.every(x=>!x.fieldKeys.some(k=>blueprint.privacy.customerFields.includes(k))),"Contact fields leaked"));
 test("Support labels include all products and support channels",()=>{const l=find(p(),"customer-support").desired.labels.map(x=>x.name);assert(l.includes("product:sample-product")&&l.includes("product:second-product")&&l.includes("communication-channel:email")&&!l.includes("type:bug"),"Invalid support labels")});
 test("Duplicate registry bindings rejected",()=>{const r=clone(registry);r.repositories.documentation="r1";r.repositories["company-config"]="r1";rejects(()=>p(inventory,r),"Duplicate or invalid registry ID")});
 test("Missing private visibility blocks binding",()=>{const i=clone(inventory),r=clone(registry);i.repositories=[{id:"r1",name:"documentation",ownerId:i.organization.id}];r.repositories.documentation="r1";assert(find(p(i,r),"documentation").decision==="BLOCKED","Unsafe visibility")});
 test("Orphan binding never deletes",()=>{const r=clone(registry);r.repositories.old="r1";assert(p(inventory,r).actions.some(a=>a.decision==="REVIEW_ORPHAN"),"Orphan missed")});
 test("Primary workflow mismatch rejected",()=>{const c=clone(company);c.projects.find(x=>x.key==="hardware").repositoryKeys.push("sample-software");rejects(()=>p(inventory,registry,c),"workflow/privacy mismatch")});
 test("Bound exact identity requires configuration review",()=>{const i=clone(inventory),r=clone(registry);i.repositories=[{id:"r1",name:"documentation",ownerId:i.organization.id,visibility:"private"}];r.repositories.documentation="r1";assert(find(p(i,r),"documentation").decision==="BOUND_REVIEW","Missing review")});
 test("Role labels match the policy exactly",()=>{const o=p();for(const a of o.actions.filter(x=>x.kind==="repositories"&&x.desired)){const actual=a.desired.labels.filter(l=>l.name.startsWith("type:")).map(l=>l.name).sort();const expected=policy.roleAllowedTypes[a.desired.role].map(t=>"type:"+t.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")).sort();assert(JSON.stringify(actual)===JSON.stringify(expected),"Role/type label mismatch: "+a.key)}});
 test("Invalid role policy rejected",()=>{const x=clone(policy);x.roleAllowedTypes.software.push("Invalid Type");rejects(()=>plan(master,blueprint,company,inventory,registry,x),"Invalid role/type policy")});
 return results;
}
const results=runTests(read("../config/workspace-template.json"),read("../config/company-blueprint.json"),read("../examples/company.example.json"),read("../examples/inventory.example.json"),read("../examples/registry.example.json"),read("../config/business-rules.json"));
console.log(JSON.stringify(results,null,2));
if(results.some(x=>!x.pass))process.exitCode=1;
