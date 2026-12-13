// Fixed identity-bound access operations. Never accept arbitrary endpoints or credentials.
import {createHash} from "node:crypto";
const check=(v,m)=>{if(!v)throw Error(m)};
const numeric=x=>typeof x==="string"&&/^[1-9][0-9]*$/.test(x)&&Number.isSafeInteger(Number(x));
const same=(a,b)=>typeof a==="string"&&typeof b==="string"&&a.toLowerCase()===b.toLowerCase();
const login=x=>typeof x==="string"&&/^[a-z0-9](?:[a-z0-9-]{0,38})$/i.test(x);
const slug=x=>typeof x==="string"&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(x);
const name=x=>typeof x==="string"&&/^[A-Za-z0-9][A-Za-z0-9 -]{0,79}$/.test(x)&&x===x.trim();
const email=x=>typeof x==="string"&&x.length<=254&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(x);
const plain=x=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const canonical=x=>Array.isArray(x)?x.map(canonical):plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
export const accessDigest=x=>createHash("sha256").update(JSON.stringify(canonical(x))).digest("hex");
const sorted=x=>[...x].sort((a,b)=>String(a.id??a.login??a.slug).localeCompare(String(b.id??b.login??b.slug)));
const enc=encodeURIComponent;
const shape=(x,required,optional=[])=>plain(x)&&required.every(k=>Object.hasOwn(x,k))&&Object.keys(x).every(k=>required.includes(k)||optional.includes(k));
const roles=["pull","triage","push","maintain"];
const permissionRank={none:0,read:1,pull:1,triage:2,write:3,push:3,maintain:4,admin:5};
const normalizeRole=x=>({pull:"read",push:"write"}[x]??x);
export function parseAccessRequest(x,{remote=false}={}){
 check(plain(x)&&typeof x.operation==="string","Invalid access request");
 const op=x.operation;check(!remote||!["remove-user","delete-team"].includes(op),"Organization removal and team deletion require the local owner route");
 const fields={
  audit:["operation"],"audit-user":["operation","username"],"invite-user":["operation"],
  "remove-user":["operation","username"],"create-team":["operation","name"],"update-team":["operation","team"],
  "delete-team":["operation","team"],"set-team-member":["operation","team","username","role"],
  "remove-team-member":["operation","team","username"],"grant-team-access":["operation","team","repository","permission"],
  "revoke-team-access":["operation","team","repository"],"grant-user-access":["operation","username","repository","permission"],
  "revoke-user-access":["operation","username","repository"]
 };
 const optional={"invite-user":["email","username","team"],"create-team":["description","parent"],"update-team":["name","description"]};
 check(Object.hasOwn(fields,op)&&shape(x,fields[op],optional[op]??[]),"Unknown operation or request fields");
 if("username" in x)check(login(x.username),"Invalid GitHub login");
 if("email" in x)check(email(x.email)&&!remote,"Email invitations are local-owner only; never store emails in request PRs");
 if(op==="invite-user")check(("email" in x)!==("username" in x),"Supply exactly one email or username");
 for(const k of ["team","parent","repository"])if(k in x)check(slug(x[k]),"Invalid "+k);
 if("name" in x)check(name(x.name),"Invalid team name");
 if("description" in x)check(typeof x.description==="string"&&x.description.length<=200&&!/[\x00-\x1f\x7f]/.test(x.description),"Invalid description");
 if(op==="update-team")check("name" in x||"description" in x,"No team change specified");
 if("role" in x)check(["member","maintainer"].includes(x.role),"Invalid team role");
 if("permission" in x)check(roles.includes(x.permission),"Use pull, triage, push or maintain; owner/admin grants are excluded");
 return structuredClone(x);
}
export function accessTargets(registry){
 check(registry?.schemaVersion===2&&numeric(registry.organizationId)&&login(registry.organization)&&numeric(registry.systemRepositories?.config?.id)&&numeric(registry.systemRepositories?.assistant?.id),"Invalid workspace registry");
 const rows=[{...registry.systemRepositories.assistant,key:"aio-workspace-ai-assistant",readOnly:true},...Object.entries(registry.repositories).map(([key,r])=>({...r,key,readOnly:false}))];
 if(registry.documentation?.internal)rows.push({...registry.documentation.internal,key:"document-center",readOnly:false});
 check(rows.every(r=>numeric(r.id)&&typeof r.nodeId==="string"&&slug(r.name)&&slug(r.key)&&r.id!==registry.systemRepositories.config.id&&r.name!=="aio-workspace-config")&&new Set(rows.map(r=>r.id)).size===rows.length&&new Set(rows.map(r=>r.key)).size===rows.length,"Invalid or protected target binding");
 return rows;
}
export function planAccess(request,ctx,a){
 const q=parseAccessRequest(request,{remote:ctx.remote===true}),op=q.operation;
 const org=ctx.registry.organization,oid=ctx.registry.organizationId,base="orgs/"+enc(org),targets=accessTargets(ctx.registry);
 check(numeric(ctx.actorId)&&numeric(ctx.configId)&&ctx.configId===ctx.registry.systemRepositories.config.id&&/^[a-f0-9]{40}$/.test(ctx.configHead),"Invalid access approval context");
 const teamBase=base+"/teams",members=base+"/memberships",invitations=base+"/invitations";
 const get=(p)=>a.get(p),list=(p)=>a.list(p),maybe=(p)=>a.optional(p);
 const allTeams=()=>sorted(list(teamBase));
 const team=(s)=>{
  const t=get(teamBase+"/"+enc(s));
  check(t.slug===s&&numeric(String(t.id))&&String(t.organization?.id)===oid,"Team identity or scope mismatch");
  return {id:String(t.id),slug:t.slug,name:t.name,description:t.description??"",privacy:t.privacy,parentId:t.parent?String(t.parent.id):null};
 };
 const user=(u)=>{
  const r=get("users/"+enc(u));check(r.type==="User"&&same(r.login,u)&&numeric(String(r.id)),"User identity mismatch");
  return {id:String(r.id),login:r.login};
 };
 const membership=(u)=>{
  const m=maybe(members+"/"+enc(u.login));
  if(m)check(String(m.user?.id)===u.id&&String(m.organization?.id)===oid,"Organization membership identity mismatch");
  return m?{role:m.role,state:m.state}:null;
 };
 const activeMember=(u)=>{const m=membership(u);check(m?.state==="active"&&m.role==="member"&&u.id!==ctx.actorId,"Active non-owner member required");return m};
 const target=(k)=>{
  const t=targets.find(r=>r.key===k||r.name===k);
  check(t&&k!=="aio-workspace-config","Target must be a registered private business, Assistant or internal documentation repository");
  const r=get("repos/"+enc(org)+"/"+enc(t.name));
  check(String(r.id)===t.id&&r.node_id===t.nodeId&&String(r.owner?.id)===oid&&r.name===t.name&&r.private===true&&r.visibility==="private"&&!r.archived&&!r.fork,"Repository identity or privacy drift");
  return {id:t.id,nodeId:t.nodeId,name:t.name,readOnly:t.readOnly};
 };
 const repoPath=r=>"repos/"+enc(org)+"/"+enc(r.name);
 const effective=(r,u)=>{
  const x=maybe(repoPath(r)+"/collaborators/"+enc(u.login)+"/permission");
  if(!x)return "none";
  check(String(x.user?.id)===u.id&&Object.hasOwn(permissionRank,x.permission),"Effective permission identity mismatch");
  return normalizeRole(x.role_name??x.permission);
 };
 const direct=(r,u)=>list(repoPath(r)+"/collaborators?affiliation=direct").find(x=>String(x.id)===u.id);
 const teamPermission=(t,r)=>{
  const v=a.teamRepository(teamBase+"/"+enc(t.slug)+"/repos/"+enc(org)+"/"+enc(r.name));
  if(!v)return "none";
  check(String(v.id)===r.id&&v.node_id===r.nodeId&&v.permissions&&typeof v.permissions==="object","Team repository identity or permission unavailable");
  return ["admin","maintain","push","triage","pull"].find(k=>v.permissions[k]===true)??"none";
 };
 const tm=(t,u)=>{const m=maybe(teamBase+"/"+enc(t.slug)+"/memberships/"+enc(u.login));return m?{role:m.role,state:m.state}:null};
 const pending=(u,e)=>sorted(list(invitations).filter(x=>u?same(x.login,u.login):same(x.email,e)));
 const before={};
 let mutation=null,expect=null,notice=null;
 const write=(path,method,body,verification)=>{mutation={path,method,...(body===undefined?{}:{body})};expect=verification};
 if(op==="audit"){
  before.members=sorted(list(base+"/members").map(x=>({id:String(x.id),login:x.login})));
  before.teams=allTeams().map(x=>({id:String(x.id),slug:x.slug,name:x.name,parentId:x.parent?String(x.parent.id):null}));
  before.repositories=targets.map(x=>({id:x.id,name:x.name,readOnly:x.readOnly}));
  before.pendingInvitations=list(invitations).length;
 }else if(op==="audit-user"){
  const u=user(q.username);before.user=u;before.membership=membership(u);
  before.teams=allTeams().map(t=>({slug:t.slug,membership:tm(team(t.slug),u)})).filter(t=>t.membership);
  before.permissions=targets.map(t=>{const r=target(t.key);return {repository:r.name,effective:effective(r,u)}});
  notice="Effective permissions may include inherited access; Project-specific roles and external repositories are not enumerated.";
 }else if(op==="invite-user"){
  const u=q.username?user(q.username):null,t=q.team?team(q.team):null;
  if(u)check(!membership(u),"Existing organization membership: use set-team-member instead");
  const existing=pending(u,q.email);check(existing.length===0,"Existing pending invitation; inspect rather than duplicate");
  before.user=u;before.email=q.email??null;before.team=t;
  write(invitations,"POST",{...(u?{invitee_id:Number(u.id)}:{email:q.email}),role:"direct_member",...(t?{team_ids:[Number(t.id)]}:{})},{kind:"invitation",user:u,email:q.email??null,team:t});
  notice="Invitation remains pending until the recipient accepts. No organization-owner role is assigned.";
 }else if(op==="remove-user"){
  const u=user(q.username);before.user=u;before.membership=activeMember(u);
  before.teams=allTeams().map(t=>({slug:t.slug,membership:tm(team(t.slug),u)})).filter(t=>t.membership);
  before.permissions=targets.map(t=>{const r=target(t.key);return {repository:r.name,effective:effective(r,u)}});
  write(members+"/"+enc(u.login),"DELETE",undefined,{kind:"membership-absent",user:u});
  notice="Removing an organization member affects organization access beyond registered repositories; separate outside-collaborator or public access may remain.";
 }else if(op==="create-team"){
  const all=allTeams(),parent=q.parent?team(q.parent):null;
  check(!all.some(t=>same(t.name,q.name)||same(t.slug,q.name.toLowerCase().replace(/ +/g,"-"))),"Team name already exists");
  if(parent)check(parent.privacy==="closed","Nested teams require visible parent teams");
  before.parent=parent;before.name=q.name;
  write(teamBase,"POST",{name:q.name,description:q.description??"",privacy:"closed",...(parent?{parent_team_id:Number(parent.id)}:{})},{kind:"team-created",name:q.name,parentId:parent?.id??null,description:q.description??""});
 }else if(op==="update-team"){
  const t=team(q.team);before.team=t;
  if(q.name)check(!allTeams().some(x=>String(x.id)!==t.id&&same(x.name,q.name)),"Team name collision");
  const changes={...(q.name?{name:q.name}:{}),...("description" in q?{description:q.description}:{})};
  if(Object.entries(changes).some(([k,v])=>t[k]!==v))write(teamBase+"/"+enc(t.slug),"PATCH",changes,{kind:"team-updated",team:t,changes});
 }else if(op==="delete-team"){
  const t=team(q.team),root=teamBase+"/"+enc(t.slug);before.team=t;
  before.dependencies={members:list(root+"/members").length,repositories:list(root+"/repos").length,children:list(root+"/teams").length,invitations:list(root+"/invitations").length};
  check(Object.values(before.dependencies).every(v=>v===0),"Delete only empty teams with no child teams, repository grants or pending invitations");
  write(root,"DELETE",undefined,{kind:"team-absent",team:t});
  notice="Review any native Project/team references separately before deleting this empty team.";
 }else if(op==="set-team-member"||op==="remove-team-member"){
  const t=team(q.team),u=user(q.username);const m=membership(u);check(m?.state==="active"&&(m.role==="member"||m.role==="admin"),"Active organization member required");
  before.team=t;before.user=u;before.membership=tm(t,u);
  const path=teamBase+"/"+enc(t.slug)+"/memberships/"+enc(u.login);
  if(op==="set-team-member"&&!(before.membership?.role===q.role&&before.membership?.state==="active"))write(path,"PUT",{role:q.role},{kind:"team-member",team:t,user:u,role:q.role});
  if(op==="remove-team-member"&&before.membership)write(path,"DELETE",undefined,{kind:"team-member-absent",team:t,user:u});
  notice="Inherited membership may persist; the post-check must establish the requested result.";
 }else if(op==="grant-team-access"||op==="revoke-team-access"){
  const t=team(q.team),r=target(q.repository);if(op==="grant-team-access")check(!r.readOnly||q.permission==="pull","Assistant repository may only be shared read-only");before.team=t;before.repository=r;before.permission=teamPermission(t,r);before.affectedTeams=allTeams().filter(x=>String(x.id)===t.id||String(x.parent?.id)===t.id).map(x=>({id:String(x.id),slug:x.slug}));
  const path=teamBase+"/"+enc(t.slug)+"/repos/"+enc(org)+"/"+enc(r.name);
  if(op==="grant-team-access"){
   check(!r.readOnly||q.permission==="pull","Assistant repository may only be shared read-only");
   if(before.permission!==q.permission)write(path,"PUT",{permission:q.permission},{kind:"team-repository",team:t,repository:r,permission:q.permission});
  }else if(before.permission!=="none")write(path,"DELETE",undefined,{kind:"team-repository",team:t,repository:r,permission:"none"});
  notice="Parent/child team inheritance may affect other users. Native effective access must be checked, not inferred from a grant.";
 }else if(op==="grant-user-access"||op==="revoke-user-access"){
  const u=user(q.username),r=target(q.repository);activeMember(u);
  before.user=u;before.repository=r;before.direct=Boolean(direct(r,u));before.effective=effective(r,u);
  const path=repoPath(r)+"/collaborators/"+enc(u.login);
  if(op==="grant-user-access"){
   check(!r.readOnly||q.permission==="pull","Assistant repository may only be shared read-only");
   if(!before.direct||before.effective!==normalizeRole(q.permission))write(path,"PUT",{permission:q.permission},{kind:"user-repository",user:u,repository:r,permission:q.permission});
  }else if(before.direct)write(path,"DELETE",undefined,{kind:"user-repository-removed",user:u,repository:r});
  notice="Removing a direct grant does not remove inherited or team access; report remaining effective access.";
 }
 const plan={schemaVersion:1,organization:org,organizationId:oid,configId:ctx.configId,configHead:ctx.configHead,actorId:ctx.actorId,...(ctx.requestBinding?{requestBinding:ctx.requestBinding}:{}),request:q,before,mutation,expect,notice};
 return {...plan,digest:accessDigest(plan)};
}
export function verifyAccessResult(plan,a,response){
 const v=plan.expect,org=plan.organization,oid=plan.organizationId,base="orgs/"+enc(org),tb=base+"/teams";
 if(!v)return {status:plan.mutation?"UNVERIFIED":"NO_CHANGE"};
 const checkTeam=(slug,id)=>{const t=a.get(tb+"/"+enc(slug));check(String(t.id)===id&&String(t.organization?.id)===oid,"Team readback identity mismatch");return t};
 const currentUser=()=>a.get("users/"+enc(v.user.login));
 const checkUser=()=>check(String(currentUser().id)===v.user.id,"User readback identity mismatch");
 let result={status:"VERIFIED",operation:plan.request.operation};
 switch(v.kind){
 case "invitation":{
  const id=String(response?.id??"");check(numeric(id),"Invitation receipt missing");
  const i=a.list(base+"/invitations").find(x=>String(x.id)===id);
  check(i&&(v.user?same(i.login,v.user.login):same(i.email,v.email))&&i.role==="direct_member","Pending invitation readback mismatch");
  const ts=a.list(base+"/invitations/"+id+"/teams");
  check(ts.length===(v.team?1:0)&&(!v.team||String(ts[0].id)===v.team.id),"Invitation team readback mismatch");
  result={...result,status:"INVITATION_PENDING",invitationId:id};break;
 }
 case "membership-absent":checkUser();check(a.optional(base+"/memberships/"+enc(v.user.login))===null,"Organization membership remains");break;
 case "team-created":{
  const id=String(response?.id??"");check(numeric(id)&&slug(response?.slug),"Team creation receipt missing");
  const t=checkTeam(response.slug,id);check(t.name===v.name&&t.privacy==="closed"&&(t.parent?String(t.parent.id):null)===v.parentId&&(t.description??"")===v.description,"Team creation readback mismatch");
  result.team={id,slug:t.slug};break;
 }
 case "team-updated":{
  check(slug(response?.slug),"Team update receipt missing");const t=checkTeam(response.slug,v.team.id);
  check(Object.entries(v.changes).every(([k,x])=>(t[k]??"")===x),"Team update readback mismatch");result.team={id:v.team.id,slug:t.slug};break;
 }
 case "team-absent":check(!a.list(tb).some(t=>String(t.id)===v.team.id),"Team still exists");break;
 case "team-member":case "team-member-absent":{
  checkTeam(v.team.slug,v.team.id);checkUser();const m=a.optional(tb+"/"+enc(v.team.slug)+"/memberships/"+enc(v.user.login));
  check(v.kind==="team-member"?m?.role===v.role&&m.state==="active":m===null,"Requested team membership not established; inherited access may remain");break;
 }
 case "team-repository":{
  checkTeam(v.team.slug,v.team.id);
  const r=a.teamRepository(tb+"/"+enc(v.team.slug)+"/repos/"+enc(org)+"/"+enc(v.repository.name));
  check(!r||String(r.id)===v.repository.id&&r.node_id===v.repository.nodeId,"Team repository readback identity mismatch");
  const p=r?["admin","maintain","push","triage","pull"].find(k=>r.permissions?.[k]===true):"none";
  check(p===v.permission,"Team repository permission readback mismatch; inherited access may remain");break;
 }
 case "user-repository":case "user-repository-removed":{
  checkUser();const rp="repos/"+enc(org)+"/"+enc(v.repository.name);
  const d=a.list(rp+"/collaborators?affiliation=direct").find(x=>String(x.id)===v.user.id),e=a.optional(rp+"/collaborators/"+enc(v.user.login)+"/permission");
  check(!e||String(e.user?.id)===v.user.id,"Permission readback identity mismatch");
  const effective=e?normalizeRole(e.role_name??e.permission):"none";
  if(v.kind==="user-repository")check(d&&effective===normalizeRole(v.permission),"Direct grant or effective role not established; inspect inherited access");
  else check(!d,"Direct grant remains");
  result.effective=effective;break;
 }
 default:throw Error("Unknown verification kind");
 }
 return result;
}
export function applyAccess(request,ctx,a,approvedDigest){
 const plan=planAccess(request,ctx,a);
 check(plan.digest===approvedDigest,"Access plan changed; review a fresh digest");
 if(!plan.mutation)return {status:"NO_CHANGE",digest:plan.digest,operation:request.operation};
 a.guard?.(plan);
 const response=a.mutate(plan.mutation.path,plan.mutation.method,plan.mutation.body);
 a.onMutationReturned?.();
 return {...verifyAccessResult(plan,a,response),digest:plan.digest};
}
