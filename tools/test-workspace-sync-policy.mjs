import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {canonicalRoute,syncScope} from "./workspace-sync-policy.mjs";
const get=p=>JSON.parse(readFileSync(new URL("../config/"+p,import.meta.url),"utf8"));
const master=get("workspace-template.json"),blue=get("company-blueprint.json"),business=get("business-rules.json");
const registry={schemaVersion:2,organizationId:"123",systemRepositories:{config:{id:"456",nodeId:"R_c",name:"aio-workspace-config"}},repositories:{shared:{id:"789",nodeId:"R_s",name:"shared-business-operations",role:"business-operations"}},projects:{site:{id:"P_site",profile:"operations",workflow:"operations",repositoryKeys:["shared"],repositoryNodeIds:["R_s"],productKey:null,fields:[{id:"F",name:"Status",dataType:"SINGLE_SELECT",options:[{id:"O",name:"In Progress"}]}]},marketing:{id:"P_marketing",profile:"operations",workflow:"operations",repositoryKeys:["shared"],repositoryNodeIds:["R_s"],productKey:null,fields:[{id:"F2",name:"Status",dataType:"SINGLE_SELECT",options:[{id:"O2",name:"In Progress"}]}]}},products:{}};
const policy={schemaVersion:2,enabled:true,organizationId:"123",configRepositoryId:"456",actorIds:["42"]},actors=[{id:"42",permission:"admin"}];
assert.equal(syncScope(registry,policy).length,2);assert.throws(()=>syncScope(registry,{...policy,enabled:false}));
const issue={id:"1",nodeId:"I_1",repositoryId:"789",state:"open",labels:["project:site","workflow:operations","stage:in-progress","type:task"]};
const plan=i=>canonicalRoute(registry,master,blue,business,"shared",i,actors,policy);
assert.equal(plan(issue).projectId,"P_site");
assert.equal(plan({...issue,labels:issue.labels.map(x=>x==="project:site"?"project:marketing":x)}).projectId,"P_marketing");
assert.equal(plan({...issue,labels:issue.labels.slice(1)}),null);
assert.throws(()=>plan({...issue,labels:[...issue.labels,"project:marketing"]}),/Ambiguous/);
assert.throws(()=>plan({...issue,state:"closed"}),/state/);
assert.throws(()=>canonicalRoute(registry,master,blue,business,"shared",issue,[{id:"999",permission:"admin"}],policy),/actor/);
assert.throws(()=>plan({...issue,labels:[...issue.labels,"product:other"]}),/Product/);
console.log("Generation 2 sync routing: explicit scope, shared-repository isolation, actor, state and product validation passed.");

import {verifyScopedInstallation} from "./workspace-app-scope.mjs";
import {appPermissions} from "./github-app-manifest.mjs";
for(const selection of ["all","selected"]){
 const calls=[],installation={id:42,account:{id:123},repository_selection:selection,suspended_at:null,permissions:appPermissions};
 const requester=async(endpoint,token,method="GET",body)=>{calls.push({endpoint,method,body});if(method==="POST"){assert.deepEqual(body,{repository_ids:[456]});return {token:"mock"}}if(method==="DELETE")return null;return {total_count:1,repositories:[{id:456,private:true,owner:{id:123}}]}};
 assert.equal(await verifyScopedInstallation({installs:[installation],orgId:"123",expectedIds:["456"],jwt:"mock",requester}),selection);
 assert.equal(calls.at(-1).method,"DELETE");
}
console.log("Fixture-free App verification accepts both installation modes with a configuration-only scoped token.");
