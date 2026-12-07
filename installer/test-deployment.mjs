import assert from "node:assert/strict";
import {parseArgs,companyPlan,bindCheck,desiredLabels,workItemAudit} from "./bootstrap.mjs";
const args=["--organization","example-company","--organization-id","123"];
const o=parseArgs(args);
const master={templateVersion:"0.2.0",workflows:[{key:"software",stages:["To Do","Done"],terminal:"Done"}],types:[{name:"Bug",template:"bug-report"},{name:"Milestone",template:null}]};
const blueprint={templateVersion:"0.2.0"};
const company={templateVersion:"0.2.0",repositories:[{key:"company-config",role:"company-config"},{key:"software",role:"software"}],projects:[{key:"software",title:"Software Development"}]};
const role={workflows:["software"],forms:["bug-report"]},products=[{key:"sample"}];
const files=new Map([["config/workspace-template.json",JSON.stringify(master)],["config/company-blueprint.json",JSON.stringify(blueprint)],["examples/company.example.json",JSON.stringify(company)]]);
const tests=[
["deploy requires apply",()=>assert.throws(()=>parseArgs([...args,"--deploy"]))],
["explicit deploy accepted",()=>assert.equal(parseArgs([...args,"--apply","--deploy"]).deploy,true)],
["bootstrap remains unprefixed",()=>assert.equal(companyPlan(files,o).company.repositories[0].name,"company-config")],
["sample names isolated",()=>assert.equal(companyPlan(files,o).company.repositories[1].name,"aio-poc-software")],
["project titles isolated",()=>assert.equal(companyPlan(files,o).company.projects[0].title,"aio-poc-Software Development")],
["target organization bound",()=>assert.equal(companyPlan(files,o).company.organization.id,"123")],
["unbound collision refused",()=>assert.throws(()=>bindCheck([{name:"sample",id:9}],{},"a","sample",x=>x.id))],
["bound ID accepted",()=>assert.equal(bindCheck([{name:"sample",id:9}],{a:{id:"9"}},"a","sample",x=>x.id).id,9)],
["bound ID drift rejected",()=>assert.throws(()=>bindCheck([{name:"sample",id:9}],{a:{id:"10"}},"a","sample",x=>x.id))],
["missing bound resource rejected",()=>assert.throws(()=>bindCheck([],{a:{id:"9"}},"a","sample",x=>x.id))],
["label policy is role specific",()=>assert.equal(desiredLabels(master,role,products).map(x=>x.name).join(","),"workflow:software,stage:to-do,stage:done,type:bug,product:sample")],
["audit read-only",()=>{const y=workItemAudit(master,role,products);assert.ok(y.includes("issues: read"));assert.ok(!y.includes("issues: write"));assert.ok(y.includes("--method','GET"));assert.ok(!y.includes("secrets."))}]
];
for(const [name,run] of tests){run();console.log("PASS "+name)}console.log(tests.length+" deployment checks passed");
