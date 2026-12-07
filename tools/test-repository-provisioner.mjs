import { readFileSync } from "node:fs";
import { check, validateManifest, provision } from "./repository-provisioner.mjs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const pilot=read("../examples/repositories.example.json");
const blueprint=read("../config/company-blueprint.json");
const cases=[];
function test(name,fn){cases.push({name,fn})}
function copy(x){return JSON.parse(JSON.stringify(x))}
const good=(e,id=10)=>({id,node_id:"R_example_"+id,owner:{id:123456789,login:"example-company"},name:e.name,private:true,visibility:"private",html_url:"https://github.com/example-company/"+e.name});
test("plan creates eight private repo proposals",()=>{const a=validateManifest(pilot,blueprint);check(a.length===8&&a.every(x=>x.body.private&&x.body.auto_init),"Wrong plan")});
test("reject duplicate key",()=>{const p=copy(pilot);p.repositories.push(p.repositories[0]);let rejected=false;try{validateManifest(p,blueprint)}catch{rejected=true}check(rejected,"Duplicate allowed")});
test("reject public repository",()=>{const p=copy(pilot);p.repositories[0].visibility="public";let rejected=false;try{validateManifest(p,blueprint)}catch{rejected=true}check(rejected,"Public allowed")});
test("reject unprefixed name",()=>{const p=copy(pilot);p.repositories[0].name="production";let rejected=false;try{validateManifest(p,blueprint)}catch{rejected=true}check(rejected,"Unisolated name allowed")});
test("mock creates then verifies all eight",async()=>{const entries=validateManifest(pilot,blueprint);const made=new Map();let id=10;const req=async(method,path,body)=>{if(method==="POST"){check(path==="/orgs/example-company/repos","Wrong org");const d=good(body,id++);made.set(body.name,d);return{status:201,data:d}}const d=made.get(path.split("/").pop());return d?{status:200,data:d}:{status:404}};const result=await provision(pilot,blueprint,req,()=>{});check(result.length===entries.length&&result.every(x=>x.decision==="CREATED_VERIFIED"),"Missing results")});
test("unbound collision blocks before POST",async()=>{let posts=0,rejected=false;try{await provision(pilot,blueprint,async(method,path)=>{if(method==="POST")posts++;return{status:200,data:good({name:path.split("/").pop()})}},()=>{})}catch(e){rejected=String(e).includes("collision")}check(rejected&&posts===0,"Unsafe creation")});
test("bound ID drift blocks before POST",async()=>{const p=copy(pilot);p.bindings["company-config"]="99";let posts=0,rejected=false;try{await provision(p,blueprint,async(method,path)=>{if(method==="POST")posts++;return{status:200,data:good({name:path.split("/").pop()})}},()=>{})}catch(e){rejected=String(e).includes("ID mismatch")}check(rejected&&posts===0,"Unsafe identity")});
test("wrong returned owner blocked",async()=>{const p=copy(pilot);p.repositories=p.repositories.slice(0,1);let rejected=false;try{await provision(p,blueprint,async(method,path,body)=>method==="GET"?{status:404}:{status:201,data:{...good(body),owner:{id:8,login:"Other"}}},()=>{})}catch(e){rejected=String(e).includes("owner")}check(rejected,"Wrong owner accepted")});
test("bound existing verified without POST",async()=>{const p=copy(pilot);p.repositories=p.repositories.slice(0,1);p.bindings["company-config"]="10";let posts=0;const r=await provision(p,blueprint,async(method,path)=>{if(method==="POST")posts++;return{status:200,data:good({name:path.split("/").pop()})}},()=>{});check(posts===0&&r[0].decision==="EXISTS_VERIFIED","Not idempotent")});
test("bound absent never recreated",async()=>{const p=copy(pilot);p.bindings["company-config"]="10";let posts=0,rejected=false;try{await provision(p,blueprint,async(method)=>{if(method==="POST")posts++;return{status:404}},()=>{})}catch(e){rejected=String(e).includes("missing")}check(rejected&&posts===0,"Recreated bound resource")});
const results=[];
for(const c of cases){try{await c.fn();results.push({name:c.name,pass:true})}catch(e){results.push({name:c.name,pass:false,error:String(e)})}}
console.log(JSON.stringify(results,null,2));
if(results.some(x=>!x.pass))process.exitCode=1;
