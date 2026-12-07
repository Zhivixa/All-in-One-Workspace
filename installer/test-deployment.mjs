import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseArgs,companyPlan,bindCheck,desiredLabels,workItemAudit,validateDeploymentAssets,verifyProjectSchema,buildResetPlan,isDisposableResetTarget,resetTeamMembersAllowed} from "./bootstrap.mjs";
const args=["--organization","example-company","--organization-id","123"];
const o=parseArgs(args);
const master={templateVersion:"0.2.0",workflows:[{key:"software",stages:["To Do","Done"],terminal:"Done"}],types:[{name:"Bug",template:"bug-report"},{name:"Milestone",template:null}]};
const blueprint={templateVersion:"0.2.0"};
const company={templateVersion:"0.2.0",repositories:[{key:"company-config",role:"company-config"},{key:"software",role:"software"}],projects:[{key:"software",title:"Software Development"}]};
const role={workflows:["software"],forms:["bug-report"]},products=[{key:"sample"}];
const files=new Map([["config/workspace-template.json",JSON.stringify(master)],["config/company-blueprint.json",JSON.stringify(blueprint)],["examples/company.example.json",JSON.stringify(company)]]);
const tests=[
["deploy preflight is read-only by default",()=>{const p=parseArgs([...args,"--deploy"]);assert.equal(p.deploy,true);assert.equal(p.apply,false)}],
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
// Exercise the real checked-in source definitions, not only the miniature fixture.
const root=new URL("../",import.meta.url);
const sourceFiles=new Map();
function load(p){sourceFiles.set(p,readFileSync(new URL(p,root),"utf8"))}
for(const p of ["config/workspace-template.json","config/company-blueprint.json","examples/company.example.json","starter/checklists.md"])load(p);
const sourcePlan=companyPlan(sourceFiles,o);
for(const role of sourcePlan.blueprint.repositoryRoles.filter(r=>sourcePlan.company.repositories.some(x=>x.role===r.key)&&r.key!=="company-config")){
 load("starter/repository-roles/"+role.key+"/README.md");
 for(const form of role.forms)load("starter/issue-forms/"+form+".yml");
}
const schema={mutationType:{fields:["createProjectV2","createProjectV2Field","updateProjectV2Field","linkProjectV2ToRepository","createProjectV2View"].map(name=>({name}))}};
tests.push(
 ["real source assets validate",()=>validateDeploymentAssets(sourceFiles,sourcePlan)],
 ["missing starter rejected",()=>{const f=new Map(sourceFiles);f.delete("starter/checklists.md");assert.throws(()=>validateDeploymentAssets(f,sourcePlan),/Missing starter/)}],
 ["unknown repository reference rejected",()=>{const p=structuredClone(sourcePlan);p.company.projects[0].repositoryKeys.push("missing");assert.throws(()=>validateDeploymentAssets(sourceFiles,p),/Invalid project repository references/)}],
 ["duplicate project key rejected",()=>{const p=structuredClone(sourcePlan);p.company.projects.push(p.company.projects[0]);assert.throws(()=>validateDeploymentAssets(sourceFiles,p),/duplicate project keys/)}],
 ["restricted project field rejected",()=>{const p=structuredClone(sourcePlan);p.blueprint.projectProfiles[0].fieldKeys.push("customer-email");assert.throws(()=>validateDeploymentAssets(sourceFiles,p),/Restricted customer fields/)}],
 ["required Projects schema accepted",()=>verifyProjectSchema(schema)],
 ["missing Projects mutation rejected",()=>{const s=structuredClone(schema);s.mutationType.fields.pop();assert.throws(()=>verifyProjectSchema(s),/createProjectV2View/)}]
);
const resetArgs=["--organization","example-sandbox","--organization-id","123","--resume-repository-id","456"];
const ro=parseArgs([...resetArgs,"--reset"]);
const rb={id:456};
const rp={company:{repositories:[{key:"company-config",role:"company-config",name:"company-config"},{key:"software",role:"software",name:"aio-poc-software"}],projects:[{key:"software",title:"aio-poc-Software"}]},blueprint:{teams:[{key:"engineering"}]}};
const rs={sha:"test",data:{organizationId:"123",bootstrapId:"456",sourceCommit:ro.sourceCommit,prefix:"aio-poc-",repositories:{software:{id:"789"}},teams:{engineering:{id:"11"}},projects:{software:{id:"PVT_test"}}}};
const ri={repositories:[{id:456,name:"company-config"},{id:789,name:"aio-poc-software"}],teams:[{id:11,slug:"aio-poc-engineering"}],projects:[{id:"PVT_test",title:"aio-poc-Software"}]};
tests.push(
 ["reset defaults read-only",()=>assert.equal(ro.apply,false)],
 ["redeploy defaults read-only",()=>assert.equal(parseArgs([...resetArgs,"--redeploy"]).apply,false)],
 ["production reset refused",()=>assert.throws(()=>parseArgs([...args,"--resume-repository-id","456","--reset"]))],
 ["reset requires bound bootstrap",()=>assert.throws(()=>parseArgs(["--organization","example-sandbox","--organization-id","123","--reset"]))],
 ["reset and redeploy mutually exclusive",()=>assert.throws(()=>parseArgs([...resetArgs,"--reset","--redeploy"]))],
 ["reset cannot mix deploy",()=>assert.throws(()=>parseArgs([...resetArgs,"--reset","--deploy"]))],
 ["reset refuses other prefix",()=>assert.throws(()=>parseArgs([...resetArgs,"--reset","--prefix","other-"]))],
 ["reset plan excludes bootstrap",()=>assert.deepEqual(buildResetPlan(ro,rb,rp,rs,ri).repositories.map(x=>x.id),["789"])],
 ["unrelated repository blocks reset",()=>assert.throws(()=>buildResetPlan(ro,rb,rp,rs,{...ri,repositories:[...ri.repositories,{id:999,name:"other"}]}))],
 ["unrelated team blocks reset",()=>assert.throws(()=>buildResetPlan(ro,rb,rp,rs,{...ri,teams:[...ri.teams,{id:999,slug:"other"}]}))],
 ["unrelated project blocks reset",()=>assert.throws(()=>buildResetPlan(ro,rb,rp,rs,{...ri,projects:[...ri.projects,{id:"other",title:"other"}]}))],
 ["resource identity drift blocks reset",()=>assert.throws(()=>buildResetPlan(ro,rb,rp,rs,{...ri,repositories:[ri.repositories[0],{id:999,name:"aio-poc-software"}]}))],
 ["incomplete registry blocks reset",()=>assert.throws(()=>buildResetPlan(ro,rb,rp,{...rs,data:{...rs.data,teams:{}}},ri))],
 ["bootstrap identity drift blocks reset",()=>assert.throws(()=>buildResetPlan(ro,{id:999},rp,rs,ri))]
);
const owner={id:"123",login:"example-owner"};
tests.push(
 ["owner-only option requires reset",()=>assert.throws(()=>parseArgs([...args,"--allow-owner-only-teams"]))],
 ["owner-only reset remains read-only by default",()=>assert.equal(parseArgs([...resetArgs,"--reset","--allow-owner-only-teams"]).apply,false)],
 ["empty team allowed by default",()=>assert.equal(resetTeamMembersAllowed([],owner,false),true)],
 ["owner membership blocked by default",()=>assert.equal(resetTeamMembersAllowed([{id:123,login:"example-owner"}],owner,false),false)],
 ["explicit sole owner membership allowed",()=>assert.equal(resetTeamMembersAllowed([{id:123,login:"example-owner"}],owner,true),true)],
 ["same login with different ID blocked",()=>assert.equal(resetTeamMembersAllowed([{id:999,login:"example-owner"}],owner,true),false)],
 ["same ID with different login blocked",()=>assert.equal(resetTeamMembersAllowed([{id:123,login:"other"}],owner,true),false)],
 ["owner plus other member blocked",()=>assert.equal(resetTeamMembersAllowed([{id:123,login:"example-owner"},{id:999,login:"other"}],owner,true),false)],
 ["unverified owner blocked",()=>assert.equal(resetTeamMembersAllowed([{id:123,login:"example-owner"}],{login:"example-owner"},true),false)]
);
for(const [name,run] of tests){run();console.log("PASS "+name)}console.log(tests.length+" deployment checks passed");
