import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseArgs,companyPlan,bindCheck,desiredLabels,workItemAudit,validateDeploymentAssets,verifyProjectSchema,buildResetPlan,isDisposableResetTarget,resetTeamMembersAllowed,resetProductExtension,resetFixtureProjectItems} from "./bootstrap.mjs";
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

const baseProductCompany={templateVersion:"0.2.0",repositories:[{key:"company-config",role:"company-config"},{key:"software",name:"software",role:"software"}],projects:[{key:"software",title:"Software",repositoryKeys:["software"]}],products:[]};
const baseProductRegistry={schemaVersion:1,organizationId:"123",bootstrapId:"456",sourceCommit:ro.sourceCommit,prefix:"aio-poc-",repositories:{software:{id:"789",nodeId:"R1",name:"aio-poc-software",role:"software"}},projects:{software:{id:"P1",title:"aio-poc-Software",repositoryNodeIds:["R1"]}},teams:{}};
const synthetic={key:"aio-ac-010-test",status:"active",description:"Synthetic acceptance fixture.",resources:{"software-development":{repositories:{software:"aio-ac-010-test-software"},projects:{software:"aio-ac-010-test-software"}}}};
const extKey="aio-ac-010-test-software";
const overlay={schemaVersion:1,organizationId:"123",bootstrapId:"456",sourceCommit:ro.sourceCommit,baseRegistrySha:"base-sha",company:structuredClone(baseProductCompany),registry:structuredClone(baseProductRegistry),records:{[synthetic.key]:synthetic}};
overlay.company.products.push(synthetic);
overlay.company.repositories.push({key:extKey,name:extKey,role:"software"});
overlay.company.projects.push({key:extKey,title:extKey,profile:"software",repositoryKeys:[extKey]});
overlay.registry.repositories[extKey]={id:"790",nodeId:"R2",name:"aio-poc-"+extKey,role:"software"};
overlay.registry.projects[extKey]={id:"P2",title:"aio-poc-"+extKey,repositoryNodeIds:["R2"]};
const extension=x=>resetProductExtension(baseProductCompany,x,baseProductRegistry,"base-sha");
const issueFixtures=[{nodeId:"I1",repositoryNodeId:"R1"}];
const sampleItem={id:"ITEM1",projectId:"P1",contentType:"Issue",contentId:"I1",repositoryNodeId:"R1",archived:false};
tests.push(
 ["verified synthetic product extension accepted",()=>assert.equal(extension(overlay).registry.repositories[extKey].id,"790")],
 ["wrong overlay receipt rejected",()=>assert.throws(()=>extension({...overlay,baseRegistrySha:"wrong"}))],
 ["base repository drift rejected",()=>{const x=structuredClone(overlay);x.registry.repositories.software.id="999";assert.throws(()=>extension(x))}],
 ["non-synthetic product rejected",()=>{const x=structuredClone(overlay);x.company.products[0].description="Real product";assert.throws(()=>extension(x))}],
 ["unbound product resource rejected",()=>{const x=structuredClone(overlay);x.company.products[0].resources={};x.records[synthetic.key]=x.company.products[0];assert.throws(()=>extension(x))}],
 ["unbound Project link rejected",()=>{const x=structuredClone(overlay);x.registry.projects[extKey].repositoryNodeIds=["R9"];assert.throws(()=>extension(x))}],
 ["verified synthetic Project item allowed",()=>assert.equal(resetFixtureProjectItems([sampleItem],issueFixtures,"P1"),true)],
 ["draft item denied",()=>assert.equal(resetFixtureProjectItems([{...sampleItem,contentType:"DraftIssue"}],issueFixtures,"P1"),false)],
 ["wrong repository denied",()=>assert.equal(resetFixtureProjectItems([{...sampleItem,repositoryNodeId:"R2"}],issueFixtures,"P1"),false)],
 ["unknown issue denied",()=>assert.equal(resetFixtureProjectItems([{...sampleItem,contentId:"I2"}],issueFixtures,"P1"),false)],
 ["archived item denied",()=>assert.equal(resetFixtureProjectItems([{...sampleItem,archived:true}],issueFixtures,"P1"),false)],
 ["duplicate Project items rejected",()=>assert.throws(()=>resetFixtureProjectItems([sampleItem,sampleItem],issueFixtures,"P1"))]
);
for(const [name,run] of tests){run();console.log("PASS "+name)}console.log(tests.length+" deployment checks passed");
