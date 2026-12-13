import assert from "node:assert/strict";
import {parseArgs} from "../installer/bootstrap.mjs";
import {buildManifest,registrationForm,callbackCode,validateConversion,registerApp,appPermissions} from "./github-app-manifest.mjs";
const org="example-sandbox",orgId="123",args=["--organization",org,"--organization-id",orgId];
assert.equal(parseArgs([...args,"--resume-repository-id","456","--setup-sync"]).apply,false);
assert.equal(parseArgs([...args,"--deploy","--apply","--setup-sync"]).setupSync,true);
assert.throws(()=>parseArgs([...args,"--setup-sync"]));
assert.throws(()=>parseArgs([...args,"--resume-repository-id","456","--reset","--setup-sync"]));
assert.throws(()=>parseArgs(["--organization","example-company","--organization-id",orgId,"--deploy","--setup-sync"]));
const m=buildManifest(org,"http://127.0.0.1:12345/callback");
assert.equal(m.public,false);assert.equal(m.hook_attributes.active,false);assert.deepEqual(m.default_permissions,appPermissions);
assert.throws(()=>buildManifest(org,"https://example.com/callback"));
assert.throws(()=>buildManifest(org,"http://127.0.0.1:12345/callback?extra=true"));
const state="test-state",code="code1234567890";
assert.equal(callbackCode("/callback?state="+state+"&code="+code,state),code);
assert.throws(()=>callbackCode("/callback?state=wrong&code="+code,state));
assert.throws(()=>callbackCode("/callback?state="+state+"&code="+code+"&code=other",state));
assert.ok(registrationForm(org,m,state).includes("https://github.com/organizations/example-sandbox/settings/apps/new"));
const fixture={id:42,owner:{id:123},slug:"example-sync",client_id:"Iv1.example",pem:"-----BEGIN RSA PRIVATE KEY-----\nFAKE TEST KEY\n-----END RSA PRIVATE KEY-----",public:false,permissions:appPermissions,client_secret:"unused",webhook_secret:"unused"};
assert.deepEqual(Object.keys(validateConversion(fixture,orgId)).sort(),["appId","clientId","pem","slug"]);
assert.throws(()=>validateConversion({...fixture,owner:{id:999}},orgId));
assert.throws(()=>validateConversion({...fixture,permissions:{...appPermissions,administration:"write"}},orgId));
assert.throws(()=>validateConversion({...fixture,public:true},orgId));
let calls=0,callback;
const result=await registerApp(org,orgId,{timeoutMs:5000,open:url=>{callback=(async()=>{
 const form=await fetch(url);assert.equal(form.status,200);const html=await form.text();
 const s=html.match(/name="state" value="([a-f0-9]+)"/)?.[1];assert.ok(s);
 const u=new URL("/callback",url);u.searchParams.set("code",code);u.searchParams.set("state","wrong");
 assert.equal((await fetch(u)).status,400);
 u.searchParams.set("state",s);assert.equal((await fetch(u)).status,200);
 })()},fetcher:async(url,options)=>{calls++;assert.equal(url,"https://api.github.com/app-manifests/"+code+"/conversions");assert.equal(options.method,"POST");return {status:201,json:async()=>fixture}}});
await callback;assert.equal(calls,1);assert.equal(result.appId,42);assert.equal(result.clientId,"Iv1.example");
console.log("Manifest installer: sandbox-only flags, permission checks, state validation, loopback callback and mocked conversion passed.");

import {verifyScopedInstallation} from "./activate-sandbox-project-sync.mjs";
const install={id:42,account:{id:123},repository_selection:"selected",suspended_at:null,permissions:appPermissions};
const required=["456","789"], permitted=required.map(id=>({id:Number(id),private:true,owner:{id:123}}));
function scopedFixture(overrides={},available=permitted){
 const calls=[];
 const requester=async(endpoint,token,method="GET",body)=>{
  calls.push({endpoint,method,body});
  if(method==="POST"){assert.deepEqual(body,{repository_ids:[456,789]});return {token:"mock-token"}}
  if(method==="DELETE")return null;
  return {total_count:available.length,repositories:available};
 };
 return {calls,options:{installs:[{...install,...overrides}],orgId:"123",expectedIds:required,jwt:"mock-jwt",requester}};
}
for(const mode of ["selected","all"]){
 const f=scopedFixture({repository_selection:mode});
 assert.equal(await verifyScopedInstallation(f.options),mode);
 assert.equal(f.calls.length,3);assert.equal(f.calls.at(-1).method,"DELETE");
}
for(const overrides of [{repository_selection:"unknown"},{account:{id:999}},{suspended_at:"2026-01-01"},{permissions:{...appPermissions,administration:"write"}}]){
 const f=scopedFixture(overrides);
 await assert.rejects(verifyScopedInstallation(f.options),/mismatch/);assert.equal(f.calls.length,0);
}
for(const available of [permitted.slice(0,1),[...permitted,{id:999,private:true,owner:{id:123}}],[{...permitted[0],private:false},permitted[1]],[{...permitted[0],owner:{id:999}},permitted[1]]]){
 const f=scopedFixture({repository_selection:"all"},available);
 await assert.rejects(verifyScopedInstallation(f.options),/exactly the approved/);assert.equal(f.calls.at(-1).method,"DELETE");
}
const duplicate=scopedFixture();await assert.rejects(verifyScopedInstallation({...duplicate.options,expectedIds:["456","456"]}),/Invalid explicit/);
const multi=scopedFixture();await assert.rejects(verifyScopedInstallation({...multi.options,installs:[install,install]}),/exactly one App/);
console.log("Installation access: all/selected, exact scoped token, denial of extra/missing repositories and invalid installations, and token revocation passed.");
