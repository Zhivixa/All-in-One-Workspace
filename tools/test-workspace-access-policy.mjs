import assert from "node:assert/strict";
import {parseAccessRequest,planAccess,applyAccess,accessTargets} from "./workspace-access-policy.mjs";
import {bundlePath} from "../installer/configuration-bootstrap.mjs";
const org="example-sandbox",base="orgs/"+org,teamPath=base+"/teams",repoPath="repos/"+org+"/software";
const registry={schemaVersion:2,organization:org,organizationId:"100",systemRepositories:{config:{id:"200",nodeId:"C",name:"aio-workspace-config"},assistant:{id:"201",nodeId:"A",name:"aio-workspace-ai-assistant"}},repositories:{software:{id:"300",nodeId:"S",name:"software"}},documentation:{internal:{id:"400",nodeId:"D",name:"document-center"}},teams:{}};
const ctx={registry,actorId:"10",configId:"200",configHead:"a".repeat(40)};
const u={id:11,login:"reader",type:"User"},owner={id:10,login:"owner",type:"User"};
const member={state:"active",role:"member",user:u,organization:{id:100}},admin={...member,role:"admin",user:owner};
const t={id:21,slug:"engineering",name:"Engineering",description:"",privacy:"closed",organization:{id:100},parent:null};
const mkRepo=(id,node_id,name)=>({id,node_id,name,owner:{id:100},private:true,visibility:"private"});
const state=new Map([["users/reader",u],["users/owner",owner],[base+"/memberships/reader",member],[base+"/memberships/owner",admin],[teamPath+"/engineering",t],[repoPath,mkRepo(300,"S","software")],["repos/"+org+"/aio-workspace-ai-assistant",mkRepo(201,"A","aio-workspace-ai-assistant")],["repos/"+org+"/document-center",mkRepo(400,"D","document-center")]]);
const lists=new Map([[teamPath,[t]],[base+"/members",[u,owner]],[base+"/invitations",[]],[teamPath+"/engineering/members",[]],[teamPath+"/engineering/repos",[]],[teamPath+"/engineering/teams",[]],[teamPath+"/engineering/invitations",[]],[repoPath+"/collaborators?affiliation=direct",[]]]);
const writes=[];
const a={teamRepository:p=>{assert.equal(p,teamPath+"/engineering/repos/"+org+"/software");const r=lists.get(teamPath+"/engineering/repos")[0];return r?{...r,node_id:"S"}:null},get:p=>{assert(state.has(p),"Unexpected GET "+p);return structuredClone(state.get(p))},optional:p=>structuredClone(state.get(p)??null),list:p=>{assert(lists.has(p),"Unexpected list "+p);return structuredClone(lists.get(p))},guard:()=>{},mutate:(path,method,body)=>{writes.push({path,method,body});
 if(path===teamPath&&method==="POST"){const r={...t,id:22,slug:"new-team",name:body.name,description:body.description,parent:body.parent_team_id?{id:body.parent_team_id}:null};state.set(teamPath+"/new-team",r);lists.set(teamPath,[...lists.get(teamPath),r]);return r}
 if(path===teamPath+"/engineering/memberships/reader"){if(method==="PUT")state.set(path,{role:body.role,state:"active"});else state.delete(path);return null}
 if(path===teamPath+"/engineering/repos/"+org+"/software"){lists.set(teamPath+"/engineering/repos",method==="DELETE"?[]:[{id:300,permissions:{pull:true,push:body.permission==="push"}}]);return null}
 if(path===repoPath+"/collaborators/reader"){lists.set(repoPath+"/collaborators?affiliation=direct",method==="DELETE"?[]:[u]);state.set(path+"/permission",{user:u,permission:method==="DELETE"?"read":"write",role_name:method==="DELETE"?"read":"write"});return null}
 if(path===base+"/invitations"){const i={id:55,email:body.email,role:"direct_member"};lists.set(path,[i]);lists.set(path+"/55/teams",[t]);return i}
 throw Error("Unexpected mutation "+path)
}};
const plan=q=>planAccess(q,ctx,a),apply=q=>{const p=plan(q);return applyAccess(q,ctx,a,p.digest)};
assert.equal(accessTargets(registry).length,3);
assert.equal(plan({operation:"audit"}).mutation,null);
assert.equal(writes.length,0);
assert.throws(()=>parseAccessRequest({operation:"create-team",name:"Bad",endpoint:"/orgs/other"}),/fields/);
assert.throws(()=>parseAccessRequest({operation:"invite-user",email:"reader@example.invalid"},{remote:true}),/local-owner/);
assert.throws(()=>plan({operation:"grant-team-access",team:"engineering",repository:"aio-workspace-config",permission:"pull"}),/registered/);
assert.throws(()=>plan({operation:"grant-team-access",team:"engineering",repository:"aio-workspace-ai-assistant",permission:"push"}),/read-only/);
assert.throws(()=>plan({operation:"remove-user",username:"owner"}),/non-owner/);
assert.throws(()=>parseAccessRequest({operation:"grant-user-access",username:"reader",repository:"software",permission:"admin"}),/excluded/);
const create={operation:"create-team",name:"New Team",parent:"engineering"};
const p=plan(create);assert.equal(p.mutation.body.parent_team_id,21);assert.equal(writes.length,0);
assert.throws(()=>applyAccess(create,ctx,a,"0".repeat(64)),/changed/);assert.equal(writes.length,0);
assert.equal(apply(create).team.id,"22");
assert.throws(()=>plan(create),/exists/);
const join={operation:"set-team-member",team:"engineering",username:"reader",role:"member"};
assert.equal(apply(join).status,"VERIFIED");assert.equal(apply(join).status,"NO_CHANGE");
assert.equal(apply({...join,role:"maintainer"}).status,"VERIFIED");
assert.equal(apply({operation:"remove-team-member",team:"engineering",username:"reader"}).status,"VERIFIED");
const grant={operation:"grant-team-access",team:"engineering",repository:"software",permission:"push"};
assert.equal(apply(grant).status,"VERIFIED");
assert.throws(()=>plan({operation:"delete-team",team:"engineering"}),/empty teams/);
assert.equal(apply({operation:"revoke-team-access",team:"engineering",repository:"software"}).status,"VERIFIED");
assert.equal(apply({operation:"grant-user-access",username:"reader",repository:"software",permission:"push"}).effective,"write");
assert.equal(apply({operation:"revoke-user-access",username:"reader",repository:"software"}).effective,"read");
const inv={operation:"invite-user",email:"reader@example.invalid",team:"engineering"};
assert.equal(apply(inv).status,"INVITATION_PENDING");assert.throws(()=>plan(inv),/pending invitation/);
for(const path of ["tools/workspace-access-policy.mjs","tools/workspace-access-native.mjs","tools/run-workspace-access.mjs","docs/access-administration.md"])assert.deepEqual(bundlePath(path),["config","core/"+path]);
console.log("Access administration: request schema, preview/digest, owner/config protection, team hierarchy/membership, grant/revoke/inheritance, invitation readback and bundle mapping verified.");
