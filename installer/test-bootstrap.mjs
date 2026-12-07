import assert from "node:assert/strict";
import {parseArgs,blobSha,verifyRepo,buildManifest,additions} from "./bootstrap.mjs";
const args=["--organization","example-company","--organization-id","123"];
const o=parseArgs(args);
const fixture={repositories:[{key:"software",role:"software"}]};
const r={id:456,owner:{id:123,login:"example-company"},name:"company-config",private:true,visibility:"private",permissions:{admin:true},archived:false,fork:false};
const tests=[
["read-only default",()=>assert.equal(o.apply,false)],
["invalid ID",()=>assert.throws(()=>parseArgs(["--organization","example-company","--organization-id","abc"]))],
["unknown option",()=>assert.throws(()=>parseArgs([...args,"--reset"]))],
["duplicate option",()=>assert.throws(()=>parseArgs([...args,"--organization","other"]))],
["validation needs apply",()=>assert.throws(()=>parseArgs([...args,"--run-validation"]))],
["apply requested",()=>assert.equal(parseArgs([...args,"--apply"]).apply,true)],
["invalid revision",()=>assert.throws(()=>parseArgs([...args,"--source-commit","main"]))],
["valid private repo",()=>verifyRepo(r,o)],
["wrong owner rejected",()=>assert.throws(()=>verifyRepo({...r,owner:{id:999,login:"other"}},o))],
["public rejected",()=>assert.throws(()=>verifyRepo({...r,private:false},o))],
["wrong resume ID rejected",()=>assert.throws(()=>verifyRepo(r,{...o,resumeRepositoryId:"999"}))],
["manifest target bound",()=>assert.equal(buildManifest(fixture,o,"example-company",[],"456").executionRepository.id,"456")],
["name collision rejected",()=>assert.throws(()=>buildManifest(fixture,o,"example-company",[{name:"aio-poc-software"}],"456"))],
["no duplicate bootstrap",()=>assert.throws(()=>buildManifest({repositories:[{key:"company-config",role:"company-config"}]},o,"example-company",[],"456"))],
["fresh tree adds missing files",()=>assert.equal(additions(new Map(),new Map([["a","hello"]])).length,1)],
["exact repeat no change",()=>assert.equal(additions(new Map([["a",blobSha("hello")]]),new Map([["a","hello"]])).length,0)],
["drift refused",()=>assert.throws(()=>additions(new Map([["a",blobSha("old")]]),new Map([["a","new"]])))]
];
for(const [name,run] of tests){run();console.log("PASS "+name)}console.log(tests.length+" checks passed");
