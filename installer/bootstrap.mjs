#!/usr/bin/env node
// Shared, local-only installer for PowerShell and Bash. No ChatGPT dependency.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {pathToFileURL} from "node:url";
import {stdin,stdout} from "node:process";
import {mkdirSync,writeFileSync,appendFileSync} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";

const SOURCE="Zhivixa/All-in-One-Workspace";
const SOURCE_ID="1487068031";
const DEFAULT_COMMIT="14c6adb404db3325de39be72b04ed664e59af275";
// Fresh installs use guarded assets. Existing installations retain their verified original source pin.
// Immutable automation assets; keep the existing installation source pin separate.
const SYNC_COMMIT="994a70198a18fe59a2d9f2d31342d88eed125b2a";
const LEGACY_INSTALL_SOURCE="c1b57956db1480dfbcfd033e6fd06316d710d810";
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const same=(a,b)=>typeof a==="string"&&typeof b==="string"&&a.toLowerCase()===b.toLowerCase();
const id=x=>/^[1-9][0-9]*$/.test(String(x??""));
const pretty=x=>JSON.stringify(x,null,2)+"\n";
export function parseArgs(args){
 const opts={sourceCommit:DEFAULT_COMMIT,prefix:"aio-poc-",apply:false,runValidation:false,deploy:false,reset:false,redeploy:false,allowOwnerOnlyTeams:false,setupSync:false};
 const names={"--organization":"organization","--organization-id":"organizationId","--source-commit":"sourceCommit","--prefix":"prefix","--resume-repository-id":"resumeRepositoryId"};
 const seen=new Set();
 for(let i=0;i<args.length;i++){
  const key=args[i];assert(!seen.has(key),"Duplicate argument: "+key);seen.add(key);
  if(key==="--apply")opts.apply=true;
  else if(key==="--run-validation")opts.runValidation=true;
  else if(key==="--deploy")opts.deploy=true;
  else if(key==="--reset")opts.reset=true;
  else if(key==="--redeploy")opts.redeploy=true;
  else if(key==="--allow-owner-only-teams")opts.allowOwnerOnlyTeams=true;
  else if(key==="--setup-sync")opts.setupSync=true;
  else {assert(Object.hasOwn(names,key)&&i+1<args.length,"Unknown or incomplete argument: "+key);opts[names[key]]=args[++i]}
 }
 assert(/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(opts.organization??""),"Valid --organization required");
 assert(id(opts.organizationId),"Verified --organization-id required");
 assert(/^[a-f0-9]{40}$/.test(opts.sourceCommit),"Pinned --source-commit required");
 assert(/^[a-z0-9]+(?:-[a-z0-9]+)*-$/.test(opts.prefix),"Isolation prefix required");
 assert(!opts.resumeRepositoryId||id(opts.resumeRepositoryId),"Invalid resume ID");
 assert(!opts.runValidation||opts.apply,"--run-validation requires --apply");
 assert(!(opts.reset&&opts.redeploy),"Choose reset or redeploy, not both");
 assert(!opts.allowOwnerOnlyTeams||opts.reset||opts.redeploy,"Owner-only team option requires reset/redeploy");
 assert(!opts.setupSync||(!opts.reset&&!opts.redeploy&&isDisposableResetTarget(opts)&&(opts.deploy||opts.resumeRepositoryId)),"Synchronization setup requires an isolated sandbox and deploy or explicit bootstrap ID");
 if(opts.reset||opts.redeploy){
  assert(!opts.deploy&&!opts.runValidation,"Reset/redeploy cannot be combined with deploy or run-validation");
  assert(opts.resumeRepositoryId,"Reset/redeploy requires an existing verified bootstrap ID");
  assert(isDisposableResetTarget(opts),"Reset/redeploy is limited to isolated sandbox organizations and the aio-poc- prefix");
 }
 // --deploy, --reset and --redeploy alone are read-only preflight modes.
 return opts;
}
export function blobSha(content){const b=Buffer.from(content,"utf8");return createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex")}
export function verifyRepo(r,o){
 assert(r&&String(r.owner?.id)===o.organizationId&&same(r.owner?.login,o.organization)&&r.name==="company-config"&&r.private===true&&r.visibility==="private"&&r.permissions?.admin===true&&!r.archived&&!r.fork&&id(r.id),"Target repository ownership, identity, visibility or admin access mismatch");
 if(o.resumeRepositoryId)assert(String(r.id)===o.resumeRepositoryId,"Bound repository ID mismatch");
}
export function buildManifest(fixture,o,login,inventory,bootstrapId){
 const m=JSON.parse(JSON.stringify(fixture));
 m.organization={login,id:o.organizationId};m.purpose="Private approved deployment manifest; isolated sample repositories.";
 m.prefix=o.prefix;m.bindings={};m.executionRepository={name:"company-config",id:bootstrapId??"UNBOUND"};
 assert(Array.isArray(m.repositories)&&m.repositories.length>0&&m.repositories.length<=30,"Invalid repository fixture");
 const names=new Set();
 for(const r of m.repositories){
  assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.key)&&r.role!=="company-config","Invalid fixture role/key");
  r.name=o.prefix+r.key;
  assert(r.name.length<=100&&!names.has(r.name)&&!inventory.some(x=>same(x.name,r.name)),"Unbound deployment name collision or invalid name: "+r.name);
  names.add(r.name);
 }
 return m;
}
export function additions(current,files){
 for(const [path,sha] of current){if(path==="README.md")continue;assert(files.has(path)&&blobSha(files.get(path))===sha,"Unexpected content; no overwrite: "+path)}
 return [...files].filter(([path])=>!current.has(path)).map(([path,content])=>({path,mode:"100644",type:"blob",content}));
}
function gh(args,body){
 const result=spawnSync("gh",args,{encoding:"utf8",input:body===undefined?undefined:JSON.stringify(body),maxBuffer:32*1024*1024,windowsHide:true});
 assert(!result.error,"Cannot execute GitHub CLI (gh). Install and authenticate it first.");
 assert(result.status===0,"GitHub CLI command failed ("+args.slice(0,2).join(" ")+"). "+(result.stderr??"").trim()+" Stop and reconcile before retrying.");
 return result.stdout?.trim()??"";
}
function api(endpoint,method="GET",body){
 const args=["api","--hostname","github.com","--method",method,"-H","Accept: application/vnd.github+json","-H","X-GitHub-Api-Version: 2022-11-28",endpoint];
 if(body!==undefined)args.push("--input","-");
 const result=gh(args,body);return result?JSON.parse(result):null;
}
function inventory(org){
 const data=JSON.parse(gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp","orgs/"+org+"/repos?type=all&per_page=100"]));
 assert(Array.isArray(data)&&data.every(Array.isArray),"Incomplete repository inventory");
 return data.flat();
}
function readSource(o){
 const s=api("repos/"+SOURCE);assert(String(s.id)===SOURCE_ID&&s.full_name===SOURCE&&s.private===false,"Public source identity mismatch");
 const c=api("repos/"+SOURCE+"/git/commits/"+o.sourceCommit);assert(c.sha===o.sourceCommit,"Source revision mismatch");
 const t=api("repos/"+SOURCE+"/git/trees/"+c.tree.sha+"?recursive=1");assert(!t.truncated,"Incomplete source tree");
 const files=new Map();
 for(const e of t.tree){
  if(!/^(config|tools|examples|starter)\//.test(e.path)&&e.path!=="release.json")continue;
  if(e.type==="tree")continue;
  assert(e.type==="blob"&&e.mode==="100644"&&e.size<=1000000,"Unsupported source file: "+e.path);
  const b=api("repos/"+SOURCE+"/git/blobs/"+e.sha);assert(b.encoding==="base64","Unsupported blob encoding");
  const content=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(Buffer.from(b.content,"base64"));
  assert(blobSha(content)===e.sha,"Source hash mismatch: "+e.path);files.set(e.path,content);
 }
 for(const p of ["config/workspace-template.json","config/company-blueprint.json","config/business-rules.json","tools/test-planner.mjs","tools/test-issue-policy.mjs","tools/test-repository-provisioner.mjs","tools/test-provisioning-context.mjs","tools/run-repository-provisioner.mjs","examples/deployment-repositories.example.json","starter/actions/validate-company-template.yml","starter/actions/provision-company-repositories.yml","release.json"])assert(files.has(p),"Required source missing: "+p);
 files.set(".github/workflows/validate-company-template.yml",files.get("starter/actions/validate-company-template.yml"));
 files.set(".github/workflows/provision-company-repositories.yml",files.get("starter/actions/provision-company-repositories.yml"));
 files.set("AIO-INSTALLATION.md","# All-in-One Workspace bootstrap\nSource: https://github.com/"+SOURCE+"/tree/"+o.sourceCommit+"\nPrivate configuration. Review administrator access and run offline validation before enabling any credentials.\n");
 return files;
}
function branchCommit(target,r){
 const ref=api("repos/"+target+"/git/ref/heads/"+encodeURIComponent(r.default_branch));
 return api("repos/"+target+"/git/commits/"+ref.object.sha);
}
function treeMap(target,sha){
 const t=api("repos/"+target+"/git/trees/"+sha+"?recursive=1");assert(!t.truncated,"Incomplete target tree");
 const map=new Map();
 for(const e of t.tree){if(e.type==="tree")continue;assert(e.type==="blob"&&e.mode==="100644","Unexpected target file type: "+e.path);map.set(e.path,e.sha)}
 return map;
}
function verifyFiles(map,files){for(const [p,c] of files)assert(map.get(p)===blobSha(c),"Installed/proposed file hash mismatch: "+p)}

function ghInteractive(args){
 // API-only authorization: disable optional Git/SSH credential setup prompts.
 // Explicit --web on login still uses GitHub's browser/device authorization.
 const r=spawnSync("gh",args,{stdio:"inherit",windowsHide:true,env:{...process.env,GH_PROMPT_DISABLED:"1"}});
 assert(!r.error&&r.status===0,"GitHub authorization did not complete. Retry the installer.");
}
async function interactiveArgs(){
 assert(stdin.isTTY,"Run the installer in an interactive terminal.");
 console.log("\nAll-in-One Workspace | Interactive installer");
 const status=spawnSync("gh",["auth","status","--hostname","github.com","--active"],{encoding:"utf8",windowsHide:true});
 if(status.error)throw Error("GitHub CLI is not available.");
 if(status.status!==0){
  console.log("Sign in to GitHub in your browser (API access only; Git is not required).");
  ghInteractive(["auth","login","--hostname","github.com","--web","--scopes","repo,read:org,workflow,admin:org,project"]);
 }else{
  console.log("Using the existing GitHub CLI session.");
 }
 // Read status without displaying or retrieving a token. Refresh only when necessary.
 const current=spawnSync("gh",["auth","status","--hostname","github.com","--active"],{encoding:"utf8",windowsHide:true});
 const statusText=(current.stdout??"")+"\n"+(current.stderr??"");
 const scopes=statusText.match(/Token scopes:\s*([^\r\n]+)/i)?.[1]??"";
 const granted=new Set(scopes.replace(/['"]/g,"").split(",").map(s=>s.trim()));
 if(current.status!==0||!["repo","read:org","workflow","admin:org","project"].every(s=>granted.has(s)||s==="read:org"&&granted.has("admin:org"))){
  console.log("Authorize the repository, organization and workflow scopes if requested.");
  ghInteractive(["auth","refresh","--hostname","github.com","--scopes","repo,read:org,workflow,admin:org,project"]);
 }
 const account=api("user");
 const rl=createInterface({input:stdin,output:stdout});
 try{
  console.log("Signed in as: "+account.login);
  const organization=(await rl.question("Target GitHub organization login: ")).trim();
  assert(/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(organization),"Invalid organization login.");
  const member=api("user/memberships/orgs/"+organization);
  assert(member.state==="active"&&member.role==="admin"&&same(member.organization?.login,organization)&&id(member.organization?.id),"Active organization owner required.");
  const organizationId=String(member.organization.id);
  console.log("Verified organization: "+member.organization.login+" (ID "+organizationId+")");
  const repos=inventory(organization);
  const existing=repos.filter(r=>same(r.name,"company-config"));
  assert(existing.length<=1,"Ambiguous bootstrap repository.");
  const options=["--organization",member.organization.login,"--organization-id",organizationId];
  if(existing.length){
   const r=api("repos/"+organization+"/company-config");
   verifyRepo(r,{organization,organizationId});
   console.log("Existing private company-config: "+r.html_url+" (ID "+r.id+"). No automatic adoption.");
   const answer=(await rl.question("To resume this exact bootstrap, enter its verified repository ID (otherwise leave blank): ")).trim();
   assert(answer===String(r.id),"Resume not approved. No resources changed.");
   options.push("--resume-repository-id",answer);
   if(/-sandbox$/i.test(organization)&&treeMap(organization+"/company-config",branchCommit(organization+"/company-config",r).tree.sha).has("config/deployment/project-sync.json")){
    const choice=(await rl.question("Continue automatic Project synchronization setup only (no redeployment)? [Y/n] ")).trim();
    if(!choice||/^y(es)?$/i.test(choice))return [...options,"--apply","--setup-sync"];
   }
  }
  // Keep the established default install/resume path; destructive modes are explicit CLI switches.
  options.push("--apply","--run-validation","--deploy");
  if(/-sandbox$/i.test(organization)&&/^y(es)?$/i.test((await rl.question("Include automatic Project synchronization pilot setup in this installation? [y/N] ")).trim()))options.push("--setup-sync");
  return options;
 }finally{rl.close()}
}


// Local administrator deployment. Never export the CLI credential into Actions.
const STATE_PATH="config/deployment/installation-state.json";
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function listRest(endpoint){
 const data=JSON.parse(gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp",endpoint+(endpoint.includes("?")?"&":"?")+"per_page=100"]));
 assert(Array.isArray(data)&&data.every(Array.isArray),"Incomplete REST inventory");
 return data.flat();
}
function gql(query,variables={}){
 const r=api("graphql","POST",{query,variables});
 assert(!r.errors?.length&&r.data,"GraphQL request failed; check scope and live schema");
 return r.data;
}
function mutation(name,type,input,selection){
 // Internal fixed mutation names and selections only. No externally supplied API relay.
 return gql("mutation($input:"+type+"!){"+name+"(input:$input){"+selection+"}}",{input})[name];
}
function orgProjects(login){
 const all=[];let cursor=null,owner;
 do{
  const r=gql("query($login:String!,$cursor:String){organization(login:$login){id login projectsV2(first:100,after:$cursor){nodes{id title number public closed} pageInfo{hasNextPage endCursor}}}}",{login,cursor}).organization;
  assert(r&&same(r.login,login),"Project organization mismatch");owner=r.id;
  all.push(...r.projectsV2.nodes);cursor=r.projectsV2.pageInfo.hasNextPage?r.projectsV2.pageInfo.endCursor:null;
 }while(cursor);
 return {owner,all};
}
function readState(o,bootstrap){
 const target=o.organization+"/company-config";
 const c=branchCommit(target,bootstrap),map=treeMap(target,c.tree.sha);
 if(!map.has(STATE_PATH))return null;
 const f=api("repos/"+target+"/contents/"+STATE_PATH+"?ref="+encodeURIComponent(bootstrap.default_branch));
 assert(f.sha===map.get(STATE_PATH)&&f.encoding==="base64","State readback mismatch");
 const data=JSON.parse(Buffer.from(f.content,"base64").toString("utf8"));
 assert(data.schemaVersion===1&&data.organizationId===o.organizationId&&data.bootstrapId===String(bootstrap.id)&&data.sourceCommit===o.sourceCommit&&data.prefix===o.prefix,"Deployment state does not match target or source");
 for(const k of ["repositories","teams","projects"])assert(data[k]&&typeof data[k]==="object"&&!Array.isArray(data[k]),"Invalid deployment state");
 return {data,sha:f.sha};
}
function saveState(o,bootstrap,state){
 const target=o.organization+"/company-config";
 const content=pretty(state.data);
 if(state.sha===blobSha(content))return;
 const body={message:"Record verified AIO installation receipts",content:Buffer.from(content).toString("base64"),branch:bootstrap.default_branch};
 if(state.sha)body.sha=state.sha;
 const r=api("repos/"+target+"/contents/"+STATE_PATH,"PUT",body);
 assert(r.content?.sha===blobSha(content),"Deployment receipt write failed");
 state.sha=r.content.sha;
}
export function companyPlan(files,o){
 const master=JSON.parse(files.get("config/workspace-template.json")),blueprint=JSON.parse(files.get("config/company-blueprint.json")),company=JSON.parse(files.get("examples/company.example.json"));
 assert(master.templateVersion===blueprint.templateVersion&&company.templateVersion===master.templateVersion,"Template versions differ");
 company.organization={login:o.organization,id:o.organizationId};
 for(const r of company.repositories){assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.key),"Invalid repository key");r.name=r.role==="company-config"?"company-config":o.prefix+r.key;assert(r.name.length<=100,"Repository name too long")}
 for(const p of company.projects)p.title=o.prefix+p.title;
 return {master,blueprint,company};
}
// Reject incomplete source definitions before any live deployment write.
export function validateDeploymentAssets(files,plan){
 const {master,blueprint,company}=plan;
 const unique=(items,label,key=x=>x.key)=>{
  assert(Array.isArray(items),label+" must be an array");
  const keys=items.map(key);
  assert(keys.every(k=>typeof k==="string"&&k.length>0)&&new Set(keys).size===keys.length,"Invalid or duplicate "+label);
  return new Set(keys);
 };
 const repos=unique(company.repositories,"repository keys");
 unique(company.repositories,"repository names",r=>r.name.toLowerCase());
 const projects=unique(company.projects,"project keys");
 unique(company.projects,"project titles",p=>p.title.toLowerCase());
 unique(company.products,"product keys");
 unique(company.products,"product names",p=>p.name.toLowerCase());
 const teams=unique(blueprint.teams,"team keys");
 unique(blueprint.repositoryRoles,"repository roles");
 unique(blueprint.projectProfiles,"project profiles");
 unique(blueprint.viewDefinitions,"view definitions",v=>v.name);
 unique(master.fields,"field keys");
 unique(master.workflows,"workflow keys");
 const refs=(values,allowed,label)=>{
  assert(Array.isArray(values)&&new Set(values).size===values.length&&values.every(x=>allowed.has(x)),"Invalid "+label);
 };
 const asset=p=>assert(typeof files.get(p)==="string"&&files.get(p).length>0,"Missing starter: "+p);
 assert(company.repositories.filter(r=>r.role==="company-config").length===1,"Exactly one company-config repository is required");
 for(const r of company.repositories){
  const role=blueprint.repositoryRoles.find(x=>x.key===r.role);assert(role,"Unknown repository role: "+r.role);
  if(r.role==="company-config")continue;
  asset("starter/repository-roles/"+r.role+"/README.md");
  asset("starter/checklists.md");
  refs(role.workflows,new Set(master.workflows.map(w=>w.key)),"role workflows");
  for(const f of role.forms)asset("starter/issue-forms/"+f+".yml");
  for(const [key,permission] of Object.entries(role.access))assert(teams.has(key)&&["read","write","triage","none"].includes(permission),"Unsupported role permission");
 }
 for(const product of company.products){
  refs(product.repositoryKeys,repos,"product repository references");
  refs(product.projectKeys,projects,"product project references");
 }
 for(const p of company.projects){
  const profile=blueprint.projectProfiles.find(x=>x.key===p.profile);assert(profile,"Unknown project profile: "+p.profile);
  refs(p.repositoryKeys,repos,"project repository references");
  refs(profile.fieldKeys,new Set(master.fields.map(f=>f.key)),"project fields");
  assert(!profile.fieldKeys.some(k=>["customer-name","customer-email"].includes(k)),"Restricted customer fields cannot enter Projects");
  for(const k of profile.fieldKeys){
   const f=master.fields.find(x=>x.key===k);
   assert(["select","text"].includes(f.type),"Unsupported native field type: "+f.type);
   if(f.type==="select")assert((k==="product"?company.products:f.options).length>0,"Empty select options: "+k);
  }
  for(const name of profile.views){
   const v=blueprint.viewDefinitions.find(x=>x.name===name);
   assert(v&&["table","board","roadmap"].includes(v.layout),"Unknown or unsupported view: "+name);
  }
 }
}
export function verifyProjectSchema(schema){
 const available=new Set(schema?.mutationType?.fields?.map(f=>f.name)??[]);
 for(const name of ["createProjectV2","createProjectV2Field","updateProjectV2Field","linkProjectV2ToRepository","createProjectV2View"])assert(available.has(name),"Required Projects mutation unavailable: "+name);
}
export function bindCheck(items,bindings,key,name,identity){
 const bound=bindings[key],named=items.filter(r=>same(name,r.name??r.slug??r.title));
 assert(named.length<=1,"Ambiguous resource: "+name);
 if(bound){assert(named.length===1&&String(identity(named[0]))===String(bound.id),"Bound resource missing or changed: "+name);return named[0]}
 assert(named.length===0,"Unbound collision: "+name+"; no automatic adoption");
 return null;
}
function verifyPrivateRepo(r,o,name,bound){
 assert(r&&String(r.owner?.id)===o.organizationId&&same(r.owner?.login,o.organization)&&r.name===name&&r.private===true&&r.visibility==="private"&&r.permissions?.admin===true&&!r.archived&&!r.fork&&id(r.id),"Private repository verification failed: "+name);
 if(bound)assert(String(r.id)===String(bound.id),"Repository ID drift: "+name);
}
function installFiles(target,r,files){
 const parent=branchCommit(target,r),current=treeMap(target,parent.tree.sha),entries=[];
 for(const [path,content] of files){
  if(current.has(path)){assert(current.get(path)===blobSha(content),"Existing file drift: "+target+"/"+path)}
  else entries.push({path,mode:"100644",type:"blob",content});
 }
 if(entries.length){
  const t=api("repos/"+target+"/git/trees","POST",{base_tree:parent.tree.sha,tree:entries});verifyFiles(treeMap(target,t.sha),files);
  const c=api("repos/"+target+"/git/commits","POST",{message:"Install reviewed AIO repository assets",tree:t.sha,parents:[parent.sha]});
  assert(branchCommit(target,r).sha===parent.sha,"Concurrent repository change");
  api("repos/"+target+"/git/refs/heads/"+encodeURIComponent(r.default_branch),"PATCH",{sha:c.sha,force:false});
 }
 verifyFiles(treeMap(target,branchCommit(target,r).tree.sha),files);
}
export function desiredLabels(master,role,products){
 const m=new Map();
 function add(name,color,description){m.set(name,{name,color,description})}
 for(const w of master.workflows.filter(w=>role.workflows.includes(w.key))){
  add("workflow:"+w.key,"1d76db","Canonical workflow");
  for(const s of w.stages)add("stage:"+slug(s),"5319e7","Canonical workflow stage");
 }
 for(const t of master.types.filter(t=>t.template&&role.forms.includes(t.template)))add("type:"+slug(t.name),"0e8a16","Logical work item type");
 for(const p of products)add("product:"+p.key,"0052cc","Product association");
 return [...m.values()];
}
function configureLabels(target,labels){
 const old=listRest("repos/"+target+"/labels");
 for(const x of labels){
  const found=old.find(y=>same(y.name,x.name));
  if(found){assert(found.name===x.name&&found.color.toLowerCase()===x.color&&found.description===x.description,"Label drift: "+target+"/"+x.name);continue}
  api("repos/"+target+"/labels","POST",x);
 }
 const verified=listRest("repos/"+target+"/labels");
 for(const x of labels)assert(verified.some(y=>y.name===x.name&&y.color.toLowerCase()===x.color&&y.description===x.description),"Label verification failed");
}
function readProject(projectId,owner){
 const r=gql("query($id:ID!){node(id:$id){... on ProjectV2{id title public closed owner{... on Organization{id}} fields(first:100){nodes{... on ProjectV2Field{id name dataType} ... on ProjectV2SingleSelectField{id name dataType options{id name color description}} ... on ProjectV2IterationField{id name dataType}} pageInfo{hasNextPage}}}}}",{id:projectId}).node;
 assert(r&&r.owner?.id===owner&&r.public===false&&!r.closed&&!r.fields.pageInfo.hasNextPage,"Project scope, visibility or inventory invalid");
 return r;
}
const optionsFor=names=>names.map(name=>({name,color:"GRAY",description:"AIO "+name}));
function ensureFields(project,profile,master,products,owner,previous=[]){
 let p=readProject(project.id,owner);
 if(profile.statusOptions.length){
  const status=p.fields.nodes.find(f=>f.name==="Status");
  assert(status?.dataType==="SINGLE_SELECT","Native Status field missing");
  if(JSON.stringify(status.options.map(x=>x.name))!==JSON.stringify(profile.statusOptions)){
   // Only replace initial default status options on an empty managed project.
   const count=gql("query($id:ID!){node(id:$id){... on ProjectV2{items(first:1){totalCount}}}}",{id:project.id}).node.items.totalCount;
   assert(count===0&&!previous.some(f=>f.name==="Status")&&JSON.stringify(status.options.map(x=>x.name))===JSON.stringify(["Todo","In Progress","Done"]),"Status drift or unexpected initial options; no destructive update");
   mutation("updateProjectV2Field","UpdateProjectV2FieldInput",{fieldId:status.id,singleSelectOptions:optionsFor(profile.statusOptions)},"projectV2Field{... on ProjectV2SingleSelectField{id}}");
  }
 }
 for(const key of profile.fieldKeys){
  const f=master.fields.find(x=>x.key===key);assert(f,"Unknown field");
  assert(!["customer-name","customer-email"].includes(key),"Restricted customer fields cannot enter Projects");
  const names=key==="product"?products.map(x=>x.name):f.options;
  const dataType=f.type==="select"?"SINGLE_SELECT":"TEXT";
  p=readProject(project.id,owner);
  const matches=p.fields.nodes.filter(x=>x.name===f.name);assert(matches.length<=1,"Duplicate field");
  if(matches.length){
   assert(matches[0].dataType===dataType&&(!names.length||JSON.stringify(matches[0].options.map(x=>x.name))===JSON.stringify(names)),"Field drift: "+f.name);
  }else{
   const input={projectId:project.id,name:f.name,dataType};
   if(dataType==="SINGLE_SELECT")input.singleSelectOptions=optionsFor(names);
   mutation("createProjectV2Field","CreateProjectV2FieldInput",input,"projectV2Field{... on ProjectV2Field{id} ... on ProjectV2SingleSelectField{id}}");
  }
 }
 p=readProject(project.id,owner);
 if(profile.statusOptions.length)assert(JSON.stringify(p.fields.nodes.find(f=>f.name==="Status")?.options?.map(x=>x.name))===JSON.stringify(profile.statusOptions),"Status readback mismatch");
 const needed=new Set([...profile.fieldKeys.map(k=>master.fields.find(f=>f.key===k).name),...(profile.statusOptions.length?["Status"]:[])]);
 const result=p.fields.nodes.filter(f=>needed.has(f.name));
 assert(result.length===needed.size,"Field readback incomplete");
 for(const old of previous)assert(result.some(f=>f.id===old.id&&f.name===old.name),"Bound project field drift");
 return result.map(f=>({id:f.id,name:f.name,dataType:f.dataType,options:f.options?.map(x=>({id:x.id,name:x.name}))??[]}));
}

function projectStructure(id,owner){
 readProject(id,owner);
 const p=gql("query($id:ID!){node(id:$id){... on ProjectV2{repositories(first:100){nodes{id} pageInfo{hasNextPage}} views(first:100){nodes{id name layout} pageInfo{hasNextPage}}}}}",{id}).node;
 assert(p&&!p.repositories.pageInfo.hasNextPage&&!p.views.pageInfo.hasNextPage,"Project links or views inventory incomplete");
 return p;
}
function configureProjectStructure(p,profile,blueprint,state,owner){
 const bound=state.projects[p.key];let current=projectStructure(bound.id,owner);
 const repoIds=p.repositoryKeys.map(k=>{const r=state.repositories[k];assert(r?.nodeId,"Missing bound repository for project");return r.nodeId});
 assert(current.repositories.nodes.every(r=>repoIds.includes(r.id)),"Unexpected project repository link");
 for(const repositoryId of repoIds)if(!current.repositories.nodes.some(r=>r.id===repositoryId))mutation("linkProjectV2ToRepository","LinkProjectV2ToRepositoryInput",{projectId:bound.id,repositoryId},"repository{id}");
 current=projectStructure(bound.id,owner);
 assert(repoIds.every(id=>current.repositories.nodes.some(r=>r.id===id)),"Project repository link readback failed");
 bound.repositoryNodeIds=repoIds;
 const views=[];
 for(const name of profile.views){
  const spec=blueprint.viewDefinitions.find(v=>v.name===name);assert(spec,"Unknown view definition");
  const layout={table:"TABLE_LAYOUT",board:"BOARD_LAYOUT",roadmap:"ROADMAP_LAYOUT"}[spec.layout];assert(layout,"Unsupported view layout");
  const matches=current.views.nodes.filter(v=>v.name===name);assert(matches.length<=1,"Duplicate view");
  let view=matches[0];
  if(view)assert(view.layout===layout,"View layout drift");
  else{
   view=mutation("createProjectV2View","CreateProjectV2ViewInput",{projectId:bound.id,name,layout},"projectV2View{id name layout}").projectV2View;
   assert(view.name===name&&view.layout===layout,"View creation mismatch");
  }
  const old=bound.views?.find(v=>v.name===name);if(old)assert(old.id===view.id,"Bound view ID drift");
  views.push({id:view.id,name,layout});
 }
 current=projectStructure(bound.id,owner);
 assert(views.every(v=>current.views.nodes.some(x=>x.id===v.id&&x.name===v.name&&x.layout===v.layout)),"View readback failed");
 bound.views=views;
}


export function workItemAudit(master,role,products,canonical=null,guard=null){
 const rules=JSON.stringify(canonical?.rules??{workflows:master.workflows.filter(w=>role.workflows.includes(w.key)).map(w=>({key:w.key,stages:w.stages.map(slug),terminal:slug(w.terminal)})),types:master.types.filter(t=>t.template&&role.forms.includes(t.template)).map(t=>slug(t.name)),products:products.map(p=>p.key)});
 const code=[
 ...(guard?["(async()=>{","const decision=await ("+guard.toString()+")();","console.log('AIO_EXECUTION_GUARD '+JSON.stringify(decision));","if(!decision.allowed)return;"]:[]),
 "const {execFileSync}=require('node:child_process');",
 "const rules="+rules+";",
 "const n=process.env.ISSUE_NUMBER;",
 "if(!/^[1-9][0-9]{0,9}$/.test(n))throw Error('Invalid issue number');",
 "const issue=JSON.parse(execFileSync('gh',['api','--hostname','github.com','--method','GET','repos/'+process.env.GITHUB_REPOSITORY+'/issues/'+n],{encoding:'utf8',maxBuffer:8*1024*1024}));",
 "if(issue.pull_request)throw Error('Expected an issue, not a pull request');",
 ...(canonical?[canonical.validator+";","auditSnapshot(issue,rules);"]:[
 "const names=issue.labels.map(l=>l.name);",
 "const group=p=>names.filter(x=>x.startsWith(p+':')).map(x=>x.slice(p.length+1));",
 "const w=group('workflow'),s=group('stage'),t=group('type'),p=group('product');",
 "const wf=rules.workflows.find(x=>x.key===w[0]);",
 "if(w.length!==1||!wf||s.length!==1||!wf.stages.includes(s[0])||t.length!==1||!rules.types.includes(t[0])||p.length>1||p.some(x=>!rules.products.includes(x)))throw Error('Canonical label validation failed');",
 "if((issue.state==='closed')!==(s[0]===wf.terminal))throw Error('Issue state does not match terminal stage');"]),
 "console.log('PASS: canonical work-item labels and issue state');",
 ...(guard?["})().catch(e=>{console.error(e.message);process.exitCode=1});"]:[])
 ].join("\n");
 return "name: Audit AIO Work Item\non:\n  workflow_dispatch:\n    inputs:\n      issue_number:\n        description: Issue number\n        required: true\n        type: string\npermissions:\n  issues: read\n"+(guard?"  actions: read\n":"")+"jobs:\n  audit:\n    if: github.event.repository.private == true && github.ref_name == github.event.repository.default_branch\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    env:\n      GH_TOKEN: "+'${{ github.token }}'+"\n"+(guard?"      AIO_GUARD_TOKEN: "+'${{ github.token }}'+"\n":"")+"      ISSUE_NUMBER: "+'${{ inputs.issue_number }}'+"\n    steps:\n      - name: Check issue labels (read-only)\n        shell: bash\n        run: |\n          node <<'AIO_AUDIT'\n"+code.split("\n").map(x=>"          "+x).join("\n")+"\n          AIO_AUDIT\n";
}
// Old immutable source pins retain their exact generated assets. New source pins
// containing the reviewed canonical module use the common policy instead.
export function repositoryPolicyAssets(plan,role,r){
 const products=plan.company.products.filter(p=>p.repositoryKeys.includes(r.key));
 if(!plan.canonical)return {labels:desiredLabels(plan.master,role,products),audit:workItemAudit(plan.master,role,products,null,plan.guard)};
 const {module,policy}=plan.canonical;
 const labels=module.labelsFor(plan.master,plan.company,role,r.key,policy).map(l=>({...l,color:l.color.toLowerCase()}));
 const rules=module.auditRules(plan.master,plan.company,role,r.key,policy);
 return {labels,audit:workItemAudit(plan.master,role,products,{rules,validator:module.auditSnapshot.toString()},plan.guard)};
}
function preflightDeployment(o,bootstrap,plan,state){
 const org=o.organization;
 verifyProjectSchema(gql("query { __schema { mutationType { fields { name } } } }").__schema);
 const actual=api("orgs/"+org);
 assert(String(actual.id)===o.organizationId&&same(actual.login,org)&&String(actual.id)!=="362847975","Invalid deployment target or publisher organization");
 const repos=inventory(org),teams=listRest("orgs/"+org+"/teams"),projects=orgProjects(org);
 assert(projects.owner===actual.node_id,"GraphQL organization ID mismatch");
 const s=state?.data??{repositories:{},teams:{},projects:{}};
 for(const r of plan.company.repositories.filter(r=>r.role!=="company-config")){
  const bound=bindCheck(repos,s.repositories,r.key,r.name,x=>x.id);
  if(bound)verifyPrivateRepo(api("repos/"+org+"/"+r.name),o,r.name,s.repositories[r.key]);
 }
 for(const t of plan.blueprint.teams)bindCheck(teams,s.teams,t.key,o.prefix+t.key,x=>x.id);
 for(const p of plan.company.projects)bindCheck(projects.all,s.projects,p.key,p.title,x=>x.id);
 const known=new Set([...(bootstrap?[String(bootstrap.id)]:[]),...Object.values(s.repositories).map(r=>String(r.id))]);
 assert(typeof actual.default_repository_permission==="string","Cannot verify organization base permission");
 assert(actual.default_repository_permission==="none"||repos.every(r=>known.has(String(r.id))),"Base permissions are not none and unrelated repositories exist; review manually");
}

function deployCompany(o,bootstrap,files,plan,state){
 const {master,blueprint,company}=plan,org=o.organization,target=org+"/company-config";
 const orgData=api("orgs/"+org);assert(String(orgData.id)===o.organizationId&&same(orgData.login,org),"Organization scope changed");
 const repos=inventory(org),teams=listRest("orgs/"+org+"/teams"),projects=orgProjects(org);
 if(!state)state={data:{schemaVersion:1,organizationId:o.organizationId,bootstrapId:String(bootstrap.id),sourceCommit:o.sourceCommit,prefix:o.prefix,repositories:{},teams:{},projects:{},pending:[]},sha:null};
 const s=state.data;
 assert(projects.owner===orgData.node_id,"GraphQL organization ID mismatch");
 const rr=company.repositories.filter(r=>r.role!=="company-config");
 const teamDefs=blueprint.teams.map(t=>({...t,name:o.prefix+t.key}));
 // Preflight every resource before any new deployment write.
 for(const r of rr)bindCheck(repos,s.repositories,r.key,r.name,x=>x.id);
 for(const t of teamDefs)bindCheck(teams,s.teams,t.key,t.name,x=>x.id);
 for(const p of company.projects)bindCheck(projects.all,s.projects,p.key,p.title,x=>x.id);
 const known=new Set([String(bootstrap.id),...Object.values(s.repositories).map(x=>String(x.id))]);
 assert(orgData.default_repository_permission==="none"||repos.every(r=>known.has(String(r.id))),"Organization base permission is not none; unrelated repositories exist. Review manually before continuing.");
 assert(typeof orgData.default_repository_permission==="string","Cannot verify organization base permission");
 if(orgData.default_repository_permission!=="none"){
  api("orgs/"+org,"PATCH",{default_repository_permission:"none"});
  assert(api("orgs/"+org).default_repository_permission==="none","Base permissions verification failed");
 }
 // No membership invitations, owner grants, or existing team adoption.
 for(const t of teamDefs){
  let team=bindCheck(teams,s.teams,t.key,t.name,x=>x.id);
  if(!team){
   const made=api("orgs/"+org+"/teams","POST",{name:t.name,description:t.description,privacy:"secret"});
   console.log("Team receipt: "+made.id+" "+made.slug);
   team=api("orgs/"+org+"/teams/"+encodeURIComponent(made.slug));
   assert(String(team.id)===String(made.id)&&team.slug===t.name&&team.privacy==="secret","Team readback mismatch");
   s.teams[t.key]={id:String(team.id),slug:team.slug,nodeId:team.node_id};saveState(o,bootstrap,state);
  }
  assert(team.privacy==="secret","Unexpected team visibility");
  const attached=listRest("orgs/"+org+"/teams/"+team.slug+"/repos");
  assert(attached.every(r=>Object.values(s.repositories).some(x=>String(x.id)===String(r.id))),"Managed team has an unrelated repository; stop");
 }
 for(const r of rr){
  let current=bindCheck(repos,s.repositories,r.key,r.name,x=>x.id);
  const role=blueprint.repositoryRoles.find(x=>x.key===r.role);assert(role,"Unknown role");
  if(!current){
   const made=api("orgs/"+org+"/repos","POST",{name:r.name,private:true,auto_init:true,has_issues:true,has_wiki:false,description:"All-in-One Workspace | "+role.description});
   console.log("Repository receipt: "+made.id+" "+made.name);
   current=api("repos/"+org+"/"+r.name);verifyPrivateRepo(current,o,r.name,{id:made.id});
   s.repositories[r.key]={id:String(current.id),name:r.name,nodeId:current.node_id,role:r.role};saveState(o,bootstrap,state);
  }else{current=api("repos/"+org+"/"+r.name);verifyPrivateRepo(current,o,r.name,s.repositories[r.key])}
  const dest=org+"/"+r.name,assets=new Map();
  assets.set("AIO-ROLE.md",files.get("starter/repository-roles/"+r.role+"/README.md"));
  assets.set("AIO-CHECKLISTS.md",files.get("starter/checklists.md"));
  const policyAssets=repositoryPolicyAssets(plan,role,r);
  assets.set(".github/workflows/aio-audit-work-item.yml",policyAssets.audit);
  for(const form of role.forms)assets.set(".github/ISSUE_TEMPLATE/"+form+".yml",files.get("starter/issue-forms/"+form+".yml"));
  for(const [p,c] of assets)assert(typeof c==="string","Missing starter: "+p);
  installFiles(dest,current,assets);
  configureLabels(dest,policyAssets.labels);
  // Grant only blueprint permissions to the explicitly created, empty role teams.
  // Never grant access to a preexisting team or individual.
  for(const [key,permission] of Object.entries(role.access)){
   if(permission==="none")continue;
   const t=s.teams[key];assert(t,"Missing role team");
   const mapped={read:"pull",write:"push",triage:"triage"}[permission];assert(mapped,"Unsupported permission");
   api("orgs/"+org+"/teams/"+t.slug+"/repos/"+dest,"PUT",{permission:mapped});
   const granted=JSON.parse(gh(["api","--hostname","github.com","--method","GET","-H","Accept: application/vnd.github.v3.repository+json","orgs/"+org+"/teams/"+t.slug+"/repos/"+dest]));
   assert(String(granted.id)===String(current.id)&&granted.permissions?.[mapped]===true&&!granted.permissions?.admin&&!granted.permissions?.maintain&&(mapped==="push"||!granted.permissions?.push)&&(mapped!=="pull"||!granted.permissions?.triage),"Team repository grant readback failed");
  }
  console.log("[VERIFIED] "+dest+" assets, labels, read-only audit workflow and configured grants");
 }
 for(const p of company.projects){
  const profile=blueprint.projectProfiles.find(x=>x.key===p.profile);assert(profile,"Unknown project profile");
  let current=bindCheck(projects.all,s.projects,p.key,p.title,x=>x.id);
  if(!current){
   const created=mutation("createProjectV2","CreateProjectV2Input",{ownerId:projects.owner,title:p.title},"projectV2{id title number public url}").projectV2;
   console.log("Project receipt: "+created.id+" "+created.title);
   assert(created.title===p.title&&created.public===false,"Project is not private; stop before adding data");
   current=readProject(created.id,projects.owner);
   s.projects[p.key]={id:current.id,number:created.number,title:current.title,fields:[]};saveState(o,bootstrap,state);
  }else current=readProject(current.id,projects.owner);
  s.projects[p.key].fields=ensureFields(current,profile,master,company.products,projects.owner,s.projects[p.key].fields);
  saveState(o,bootstrap,state);
  configureProjectStructure(p,profile,blueprint,s,projects.owner);
  saveState(o,bootstrap,state);
  console.log("[VERIFIED] Project "+p.title+" fields, links and named layouts");
 }
 s.pending=["Read-only audit and bootstrap workflow execution require actual runner verification","Native view filters, grouping and project collaborator access: separate validation required","GitHub App registration and secrets: not enabled","Privileged action triggers and runtime operation routing: not certified","Independent role acceptance and reset: pending"];
 saveState(o,bootstrap,state);
 console.log("DEPLOYMENT RECEIPTS: https://github.com/"+target+"/blob/"+bootstrap.default_branch+"/"+STATE_PATH);
 console.log("Verified resource counts: "+(Object.keys(s.repositories).length+1)+" repositories, "+Object.keys(s.teams).length+" teams, "+Object.keys(s.projects).length+" projects.");
 for(const p of s.pending)console.log("PENDING: "+p);
}


/** Disposable-only reset. No production reset, no organization or bootstrap deletion. */
export function isDisposableResetTarget(o){
 return /-sandbox$/i.test(o.organization??"")&&o.prefix==="aio-poc-"&&id(o.organizationId)&&o.organizationId!=="362847975";
}
export function buildResetPlan(o,bootstrap,plan,state,live){
 assert(isDisposableResetTarget(o),"Reset target is not an isolated sandbox");
 assert(state?.data&&state.data.organizationId===o.organizationId&&state.data.bootstrapId===String(bootstrap.id)&&state.data.sourceCommit===o.sourceCommit&&state.data.prefix===o.prefix,"Reset registry identity mismatch");
 const s=state.data;
 const exact=(defs,bindings,items,name,identity)=>{
  assert(Object.keys(bindings).length===defs.length&&defs.every(d=>Object.hasOwn(bindings,d.key)),"Incomplete or extra registry bindings");
  const result=defs.map(d=>{
   const found=bindCheck(items,bindings,d.key,name(d),identity);
   assert(found,"Missing bound resource");
   return {key:d.key,id:String(identity(found)),name:name(d)};
  });
  assert(new Set(result.map(r=>r.id)).size===result.length,"Duplicate bound identity");
  return result;
 };
 const repositories=exact(plan.company.repositories.filter(r=>r.role!=="company-config"),s.repositories,live.repositories,r=>r.name,x=>x.id);
 const teams=exact(plan.blueprint.teams,s.teams,live.teams,t=>o.prefix+t.key,x=>x.id);
 const projects=exact(plan.company.projects,s.projects,live.projects,p=>p.title,x=>x.id);
 assert(live.repositories.length===repositories.length+1&&live.repositories.some(r=>r.name==="company-config"&&String(r.id)===String(bootstrap.id)),"Unrelated repository or missing bootstrap; reset refused");
 assert(live.teams.length===teams.length&&live.projects.length===projects.length,"Unrelated team or project; reset refused");
 return {schemaVersion:1,organization:o.organization,organizationId:o.organizationId,bootstrapId:String(bootstrap.id),sourceCommit:o.sourceCommit,registrySha:state.sha,repositories,teams,projects};
}
export function resetTeamMembersAllowed(members,owner,allow){
 return Array.isArray(members)&&(members.length===0||(allow===true&&members.length===1&&id(owner?.id)&&id(members[0]?.id)&&String(members[0].id)===String(owner.id)&&same(members[0].login,owner.login)));
}
function verifiedResetOwner(o){
 const user=api("user"),member=api("user/memberships/orgs/"+o.organization);
 assert(id(user.id)&&typeof user.login==="string"&&member.state==="active"&&member.role==="admin"&&String(member.organization?.id)===o.organizationId&&same(member.organization?.login,o.organization)&&String(member.user?.id)===String(user.id),"Reset requires the verified authenticated organization owner");
 return {id:String(user.id),login:user.login};
}
function resetMemberSnapshot(members){return members.map(m=>({id:String(m.id),login:m.login})).sort((a,b)=>a.id.localeCompare(b.id))}

// Reset accepts only installation-bound, explicitly synthetic product extensions.
export function resetProductExtension(base,overlay,baseRegistry,baseRegistrySha){
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 assert(overlay?.schemaVersion===1&&overlay.baseRegistrySha===baseRegistrySha&&overlay.organizationId===baseRegistry.organizationId&&overlay.bootstrapId===baseRegistry.bootstrapId&&overlay.sourceCommit===baseRegistry.sourceCommit,"Product overlay identity mismatch");
 const registry=overlay.registry,company=overlay.company,records=overlay.records;
 assert(registry&&company&&records&&typeof records==="object"&&!Array.isArray(records)&&company.templateVersion===base.templateVersion,"Invalid product overlay");
 for(const k of ["organizationId","bootstrapId","sourceCommit","prefix","schemaVersion"])assert(registry[k]===baseRegistry[k],"Product registry identity mismatch");
 assert(eq(registry.teams,baseRegistry.teams),"Product overlay changed teams");
 for(const kind of ["repositories","projects","products"]){
  assert(Array.isArray(company[kind])&&new Set(company[kind].map(r=>r.key)).size===company[kind].length,"Invalid overlay definitions");
  for(const d of base[kind])assert(eq(company[kind].find(x=>x.key===d.key),d),"Existing product definition changed; manual review required");
 }
 const extraProducts=company.products.filter(p=>!base.products.some(b=>b.key===p.key));
 assert(Object.keys(records).length===extraProducts.length&&extraProducts.every(p=>/^aio-ac-[0-9]+-[a-z0-9-]+$/.test(p.key)&&p.status==="active"&&/^Synthetic acceptance fixture/.test(p.description??"")&&eq(records[p.key],p)),"Only registered synthetic product extensions supported");
 for(const kind of ["repositories","projects"]){
  const old=baseRegistry[kind],next=registry[kind];
  assert(next&&Object.keys(next).length===company[kind].filter(x=>x.role!=="company-config").length,"Incomplete product registry");
  for(const [k,v] of Object.entries(old))assert(eq(next[k],v),"Existing resource receipt changed; review required");
  const definitions=company[kind].filter(x=>!base[kind].some(b=>b.key===x.key));
  for(const d of definitions){
   const r=next[d.key],owners=extraProducts.filter(p=>d.key.startsWith(p.key+"-")&&Object.values(p.resources??{}).some(m=>Object.values(m[kind]??{}).includes(d.key)));
   assert(owners.length===1&&r&&typeof r.id==="string"&&(kind==="repositories"?d.name===d.key&&r.name===baseRegistry.prefix+d.key&&r.role===d.role&&typeof r.nodeId==="string":d.title===d.key&&r.title===baseRegistry.prefix+d.key),"Unbound product resource");
   if(kind==="projects")assert(d.repositoryKeys.every(k=>definitions.length&&company.repositories.some(x=>x.key===k)&&registry.repositories[k]?.nodeId&&r.repositoryNodeIds.includes(registry.repositories[k].nodeId))&&r.repositoryNodeIds.length===d.repositoryKeys.length,"Product Project link mismatch");
  }
  assert(new Set(Object.values(next).map(x=>x.id)).size===Object.keys(next).length,"Duplicate resource receipt identity");
 }
 return {company,registry,records};
}
export function resetFixtureProjectItems(items,fixtures,projectId){
 assert(Array.isArray(items)&&new Set(items.map(i=>i.id)).size===items.length,"Incomplete Project item inventory");
 return items.every(i=>typeof i.id==="string"&&i.projectId===projectId&&i.contentType==="Issue"&&!i.archived&&fixtures.some(f=>f.nodeId===i.contentId&&f.repositoryNodeId===i.repositoryNodeId));
}
function readResetProjectItems(projectId){
 const out=[];let cursor=null;
 do{
  const p=gql("query($id:ID!,$cursor:String){node(id:$id){... on ProjectV2{id items(first:100,after:$cursor){totalCount nodes{id isArchived project{id} content{__typename ... on Issue{id repository{id}}} fieldValues(first:100){totalCount nodes{__typename ... on ProjectV2ItemFieldSingleSelectValue{optionId name field{... on ProjectV2SingleSelectField{id name}}} ... on ProjectV2ItemFieldTextValue{text field{... on ProjectV2Field{id name}}} ... on ProjectV2ItemFieldNumberValue{number} ... on ProjectV2ItemFieldDateValue{date} ... on ProjectV2ItemFieldIterationValue{iterationId}} pageInfo{hasNextPage}}} pageInfo{hasNextPage endCursor}}}}}",{id:projectId,cursor}).node;
  assert(p?.id===projectId&&Array.isArray(p.items?.nodes)&&p.items.nodes.every(i=>i&&i.fieldValues&&!i.fieldValues.pageInfo.hasNextPage),"Incomplete Project items or field inventory");
  for(const i of p.items.nodes)out.push({id:i.id,projectId:i.project.id,archived:i.isArchived,contentType:i.content?.__typename??null,contentId:i.content?.id??null,repositoryNodeId:i.content?.repository?.id??null,fields:i.fieldValues.nodes});
  cursor=p.items.pageInfo.hasNextPage?p.items.pageInfo.endCursor:null;
  assert(!p.items.pageInfo.hasNextPage||cursor,"Missing Project item cursor");
  if(!cursor)assert(out.length===p.items.totalCount,"Project items changed during inventory");
 }while(cursor);
 return out.sort((a,b)=>a.id.localeCompare(b.id));
}
function resetActiveRuns(target){
 const result=[];
 for(const status of ["queued","in_progress","waiting","requested","pending"]){
  const pages=JSON.parse(gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp","repos/"+target+"/actions/runs?status="+status+"&per_page=100"]));
  assert(Array.isArray(pages)&&pages.length&&pages.every(p=>Array.isArray(p.workflow_runs)),"Incomplete active Actions inventory");
  const rows=pages.flatMap(p=>p.workflow_runs);
  assert(rows.length===pages[0].total_count,"Active Actions inventory changed");
  for(const r of rows)result.push({id:String(r.id),status:r.status,event:r.event,path:r.path,head:r.head_sha});
 }
 return [...new Map(result.map(r=>[r.id,r])).values()].sort((a,b)=>a.id.localeCompare(b.id));
}

function resetInventory(o,bootstrap,plan,state,files,baseline=plan,canonical=plan.canonical){
 const org=o.organization,actual=api("orgs/"+org),p=orgProjects(org);
 assert(String(actual.id)===o.organizationId&&same(actual.login,org)&&p.owner===actual.node_id,"Reset organization identity mismatch");
 assert(actual.default_repository_permission==="none","Organization base permission must already be none");
 const live={repositories:inventory(org),teams:listRest("orgs/"+org+"/teams"),projects:p.all};
 const result=buildResetPlan(o,bootstrap,plan,state,live);
 const owner=verifiedResetOwner(o);
 const repoNodes=new Set(Object.values(state.data.repositories).map(r=>r.nodeId));
 const summaries={repositories:[],teams:[],projects:[]},blockers=[],fixtures=[];
 const bootstrapRuns=resetActiveRuns(org+"/company-config");
 if(bootstrapRuns.length)blockers.push("Active bootstrap Actions runs: "+bootstrapRuns.map(r=>r.id+" ("+r.status+")").join(", "));
 for(const r of result.repositories){
  const target=org+"/"+r.name,actualRepo=api("repos/"+target);
  verifyPrivateRepo(actualRepo,o,r.name,{id:r.id});
  const head=branchCommit(target,actualRepo),branches=listRest("repos/"+target+"/branches"),tags=listRest("repos/"+target+"/tags");
  const issues=listRest("repos/"+target+"/issues?state=all");
  const releases=listRest("repos/"+target+"/releases");
  const role=plan.blueprint.repositoryRoles.find(x=>x.key===state.data.repositories[r.key].role);
  assert(role&&role.key===plan.company.repositories.find(d=>d.key===r.key).role,"Unknown or changed registered repository role");
  const expected=new Map([["README.md","# "+r.name+"\nAll-in-One Workspace | "+role.description+"\n"],["AIO-ROLE.md",files.get("starter/repository-roles/"+role.key+"/README.md")],["AIO-CHECKLISTS.md",files.get("starter/checklists.md")],[".github/workflows/aio-audit-work-item.yml",repositoryPolicyAssets(plan,role,plan.company.repositories.find(d=>d.key===r.key)).audit]]);
  for(const form of role.forms)expected.set(".github/ISSUE_TEMPLATE/"+form+".yml",files.get("starter/issue-forms/"+form+".yml"));
  const currentTree=treeMap(target,head.tree.sha);
  const auditPath=".github/workflows/aio-audit-work-item.yml",def=plan.company.repositories.find(d=>d.key===r.key),baseDef=baseline.company.repositories.find(d=>d.key===r.key);
  const audits=new Set([expected.get(auditPath)]);
  if(baseDef){audits.add(repositoryPolicyAssets({...baseline,canonical:null},role,baseDef).audit);if(canonical)audits.add(repositoryPolicyAssets({...baseline,canonical},role,baseDef).audit)}
  if(canonical)audits.add(repositoryPolicyAssets({...plan,canonical},role,def).audit);
  if(currentTree.size!==expected.size||[...expected].some(([path,content])=>typeof content!=="string"||(path===auditPath?![...audits].some(a=>currentTree.get(path)===blobSha(a)):currentTree.get(path)!==blobSha(content))))blockers.push("Repository contents differ from reviewed sample: "+r.name);
  const comments=listRest("repos/"+target+"/issues/comments");
  const running=resetActiveRuns(target);
  if(running.length)blockers.push("Active Actions run: "+r.name+" / "+running.map(x=>x.id+" ("+x.status+")").join(", "));
  // Only the untouched sample branches and explicitly synthetic acceptance issues may be discarded.
  if(branches.length!==1||branches[0].name!==actualRepo.default_branch||tags.length||releases.length)blockers.push("Non-sample branches, tags or releases: "+r.name);
  if(issues.some(i=>i.pull_request||!/^\[AIO-AC-[0-9]+\]/.test(i.title??"")||!/^Synthetic acceptance fixture/.test(i.body??"")))blockers.push("Non-fixture work item: "+r.name);
  if(comments.length)blockers.push("Issue comments require manual backup/review: "+r.name);
  for(const i of issues)if(!i.pull_request&&/^\[AIO-AC-[0-9]+\]/.test(i.title??"")&&/^Synthetic acceptance fixture/.test(i.body??""))fixtures.push({nodeId:i.node_id,repositoryNodeId:actualRepo.node_id,id:String(i.id)});
  summaries.repositories.push({...r,head:head.sha,tree:head.tree.sha,branches:branches.map(b=>({name:b.name,sha:b.commit.sha})),issueCount:issues.length,activeRuns:running,issues:issues.map(i=>({id:i.id,number:i.number,title:i.title,body:i.body,state:i.state,labels:i.labels.map(l=>l.name)}))});
 }
 for(const t of result.teams){
  const current=api("orgs/"+org+"/teams/"+encodeURIComponent(t.name));
  assert(String(current.id)===t.id&&current.privacy==="secret","Reset team drift: "+t.name);
  const attached=listRest("orgs/"+org+"/teams/"+encodeURIComponent(t.name)+"/repos");
  assert(attached.every(r=>result.repositories.some(x=>x.id===String(r.id))),"Team has unrelated repository");
  const members=listRest("orgs/"+org+"/teams/"+encodeURIComponent(t.name)+"/members");
  if(!resetTeamMembersAllowed(members,owner,o.allowOwnerOnlyTeams))blockers.push("Team has members outside the explicit owner-only policy: "+t.name);
  summaries.teams.push({...t,repositories:attached.map(r=>String(r.id)).sort(),members:resetMemberSnapshot(members)});
 }
 for(const x of result.projects){
  const current=readProject(x.id,p.owner);assert(current.title===x.name,"Project title changed");
  const structure=projectStructure(x.id,p.owner);
  assert(structure.repositories.nodes.every(r=>repoNodes.has(r.id)),"Project links an unrelated repository");
  const items=readResetProjectItems(x.id);
  if(!resetFixtureProjectItems(items,fixtures,x.id))blockers.push("Non-fixture, archived or inaccessible Project item requires manual backup/review: "+x.name);
  summaries.projects.push({...x,itemCount:items.length,items,fields:current.fields.nodes,links:structure.repositories.nodes.map(r=>r.id).sort(),views:structure.views.nodes});
 }
 return {...result,owner,allowOwnerOnlyTeams:o.allowOwnerOnlyTeams,summaries,fixtures,bootstrapRuns,blockers};
}
function resetDigest(plan){return createHash("sha256").update(pretty(plan)).digest("hex")}
function writeResetJournal(plan,state){
 const root=join(homedir(),".aio-workspace-reset");
 mkdirSync(root,{recursive:true,mode:0o700});
 const file=join(root,"reset-"+plan.organizationId+"-"+Date.now()+".jsonl");
 writeFileSync(file,JSON.stringify({event:"planned",at:new Date().toISOString(),plan,registry:state.data})+"\n",{flag:"wx",mode:0o600});
 return (event,resource)=>appendFileSync(file,JSON.stringify({event,at:new Date().toISOString(),resource})+"\n",{mode:0o600});
}

// Exact, source-bound operational files may be retired by a confirmed disposable reset.
async function resetContext(o,bootstrap,files,basePlan,baseState){
 const target=o.organization+"/company-config",head=branchCommit(target,bootstrap),tree=treeMap(target,head.tree.sha);
 assert(tree.get(STATE_PATH)===baseState.sha,"Installation receipt changed");
 const current=new Map(tree);current.delete(STATE_PATH);
 const retire=[],contents={};
 const read=path=>{
  const f=api("repos/"+target+"/contents/"+path+"?ref="+head.sha);
  assert(f.type==="file"&&f.encoding==="base64"&&f.sha===tree.get(path),"Operational file identity changed: "+path);
  const content=Buffer.from(f.content,"base64").toString("utf8");assert(blobSha(content)===f.sha,"Operational file bytes changed");return content;
 };
 const pinned=path=>{
  const f=api("repos/"+SOURCE+"/contents/"+path+"?ref="+(files.has("tools/workflow-execution-guard.mjs")?o.sourceCommit:tree.has("tools/workflow-execution-guard.mjs")?DEFAULT_COMMIT:SYNC_COMMIT));
  assert(f.type==="file"&&f.encoding==="base64","Missing reviewed automation file: "+path);
  const content=Buffer.from(f.content,"base64").toString("utf8");assert(blobSha(content)===f.sha,"Reviewed file hash mismatch");return content;
 };
 const retireFile=(path,content)=>{
  assert(!files.has(path)&&current.get(path)===blobSha(content),"Unknown or changed operational file: "+path);
  retire.push({path,sha:current.get(path)});contents[path]=content;current.delete(path);
 };
 const load=source=>import("data:text/javascript;base64,"+Buffer.from(source,"utf8").toString("base64"));
 const module=basePlan.canonical?.module??await load(pinned("tools/canonical-policy.mjs")),policy=JSON.parse(files.get("config/business-rules.json"));
 const canonical={module,policy};
 let plan=basePlan,state=baseState,records={};
 const productPath="config/deployment/product-state.json";
 if(tree.has(productPath)){
  const raw=read(productPath),overlay=JSON.parse(raw),base=JSON.parse(files.get("examples/company.example.json"));
  const extension=resetProductExtension(base,overlay,baseState.data,baseState.sha);
  const modified=new Map(files);modified.set("examples/company.example.json",JSON.stringify(extension.company));
  plan=companyPlan(modified,o);plan.canonical=canonical;plan.guard=basePlan.guard;validateDeploymentAssets(modified,plan);
  state={sha:baseState.sha,data:extension.registry};records=extension.records;
  retireFile(productPath,raw);
  for(const [key,record] of Object.entries(records)){
   const path="catalog/products/"+key+".json",content=read(path);
   assert(JSON.stringify(JSON.parse(content))===JSON.stringify(record),"Catalog record differs from overlay: "+key);retireFile(path,content);
  }
 }
 const syncPath="config/deployment/project-sync.json",workflowPath=".github/workflows/aio-project-sync.yml";
 let sync=null;
 if(tree.has(syncPath)){
  const raw=read(syncPath),s=JSON.parse(raw);
  assert(s.schemaVersion===1&&s.organization===o.organization&&s.organizationId===o.organizationId&&s.bootstrapId===String(bootstrap.id)&&s.sourceCommit===baseState.data.sourceCommit&&typeof s.enabled==="boolean"&&typeof s.apply==="boolean"&&Array.isArray(s.grants)&&s.grants.length>0&&s.grants.length<=20,"Synchronization config scope mismatch");
  for(const g of s.grants){
   const r=state.data.repositories[g.repositoryKey],p=state.data.projects[g.projectKey];
   assert(r&&p&&p.repositoryNodeIds.includes(r.nodeId)&&id(g.issueId)&&id(g.issueNumber)&&Array.isArray(g.actorIds)&&g.actorIds.length&&g.actorIds.every(id),"Unbound synchronization grant");
  }
  retireFile(syncPath,raw);sync={enabled:s.enabled,apply:s.apply,grants:s.grants};
  const modules=["tools/run-automatic-project-sync.mjs","tools/automatic-project-sync.mjs","tools/product-state.mjs","tools/canonical-policy.mjs","tools/project-projection-plan.mjs","tools/project-projection-executor.mjs"];
  if(tree.has("tools/workflow-execution-guard.mjs"))modules.push("tools/workflow-execution-guard.mjs","tools/run-workflow-execution-guard.mjs");
  for(const source of [...modules,"starter/actions/aio-project-sync.yml"]){
   const path=source.startsWith("starter/")?workflowPath:source;
   if(!files.has(path)){const content=pinned(source);retireFile(path,path===workflowPath?reviewedSyncWorkflow(content,tree.get(path)):content); }
  }
 }
 assert(additions(current,files).length===0,"Bootstrap files missing; reset refused");
 verifyFiles(current,files);
 const vars=sync?JSON.parse(gh(["variable","list","--repo",target,"--json","name,value"])):[];
 const enabled=vars.find(x=>x.name==="AIO_PROJECT_SYNC_ENABLED")?.value??null;
 assert(!sync||enabled===null||["true","false"].includes(enabled),"Unexpected synchronization activation variable");
 return {plan,state,canonical,head:head.sha,retire:retire.sort((a,b)=>a.path.localeCompare(b.path)),contents,sync,enabled};
}
function resetBootstrapFinish(o,bootstrap,context,baseState){
 const target=o.organization+"/company-config",parent=branchCommit(target,bootstrap);
 assert(parent.sha===context.head,"Bootstrap changed during reset");
 const clean={schemaVersion:1,organizationId:o.organizationId,bootstrapId:String(bootstrap.id),sourceCommit:o.sourceCommit,prefix:o.prefix,repositories:{},teams:{},projects:{},pending:[]};
 const entries=[...context.retire.map(x=>({path:x.path,mode:"100644",type:"blob",sha:null})),{path:STATE_PATH,mode:"100644",type:"blob",content:pretty(clean)}];
 const t=api("repos/"+target+"/git/trees","POST",{base_tree:parent.tree.sha,tree:entries}),map=treeMap(target,t.sha);
 assert(context.retire.every(x=>!map.has(x.path))&&map.get(STATE_PATH)===blobSha(pretty(clean)),"Reset bootstrap tree verification failed");
 const c=api("repos/"+target+"/git/commits","POST",{message:"Reset reviewed disposable installation receipts and operational sample files",tree:t.sha,parents:[parent.sha]});
 assert(branchCommit(target,bootstrap).sha===parent.sha,"Bootstrap changed before reset receipt update");
 api("repos/"+target+"/git/refs/heads/"+encodeURIComponent(bootstrap.default_branch),"PATCH",{sha:c.sha,force:false});
 const end=branchCommit(target,bootstrap),verified=treeMap(target,end.tree.sha);
 assert(end.sha===c.sha&&context.retire.every(x=>!verified.has(x.path))&&verified.get(STATE_PATH)===blobSha(pretty(clean)),"Reset bootstrap receipt readback failed");
 return {data:clean,sha:blobSha(pretty(clean))};
}

async function runReset(o,bootstrap,files,plan,state){
 assert(bootstrap&&state,"Reset requires a complete existing installation registry");
 // Ensure bootstrap remains an exact reviewed source installation before any deletion.
 const manifest=buildManifest(JSON.parse(files.get("examples/deployment-repositories.example.json")),o,o.organization,[],String(bootstrap.id));
 files.set("config/deployment/repositories.json",pretty(manifest));
 const org=o.organization,target=org+"/company-config";
 const getContext=()=>resetContext(o,bootstrap,files,plan,state);
 const context=await getContext();
 const inventoryPreview=ctx=>({...resetInventory(o,bootstrap,ctx.plan,ctx.state,files,plan,ctx.canonical),bootstrapHead:ctx.head,retire:ctx.retire,sync:ctx.sync,automationEnabled:ctx.enabled});
 const preview=inventoryPreview(context),digest=resetDigest(preview);
 console.log("RESET PLAN (company-config and organization preserved):");
 for(const kind of ["projects","repositories","teams"])for(const item of preview[kind])console.log("  DELETE "+kind+" "+item.name+" ("+item.id+")");
 for(const t of preview.summaries.teams)if(t.members.length&&resetTeamMembersAllowed(t.members,preview.owner,o.allowOwnerOnlyTeams))console.log("OWNER-ONLY TEAM MEMBERSHIP included in team deletion: "+t.name+" / "+t.members[0].login+" (ID "+t.members[0].id+")");
 for(const f of context.retire)console.log("  RETIRE reviewed sample file "+f.path);
 if(context.sync)console.log("  PAUSE AIO synchronization; retain App registration, key and installation. New resource IDs require re-binding after redeployment.");
 console.log("Plan SHA-256: "+digest);
 for(const b of preview.blockers)console.log("BLOCKED: "+b);
 if(!o.apply){console.log("PLAN ONLY: no resources changed.");return}
 assert(!preview.blockers.length,"Reset blocked; resolve listed items before any deletion");
 assert(stdin.isTTY,"Interactive reset confirmation required");
 const rl=createInterface({input:stdin,output:stdout});let answer;
 const phrase=(o.redeploy?"REDEPLOY ":"RESET ")+org+"/"+o.organizationId+" "+digest;
 try{
  console.log("WARNING: permanent deletion of disposable sample projects, repositories and teams. Local journal is metadata only, not a restorable full backup. Back up externally if needed. Stop all other writers.");
  answer=await rl.question("Type "+phrase+" to authorize: ");
 }finally{rl.close()}
 assert(answer===phrase,"Reset confirmation mismatch; no deletion");
 ghInteractive(["auth","refresh","--hostname","github.com","--scopes","delete_repo"]);
 const fresh=readState(o,bootstrap);assert(fresh?.sha===state.sha,"Registry changed; reset cancelled");
 const refreshed=await getContext();assert(resetDigest(inventoryPreview(refreshed))===digest,"Reset plan changed; review again");
 const schema=gql("query { __schema { mutationType { fields { name } } } }").__schema;
 assert(schema?.mutationType?.fields?.some(f=>f.name==="deleteProjectV2"),"Project deletion unavailable");
 const journal=writeResetJournal(preview,context.state);
 if(context.retire.length)journal("retire-file-backup",context.contents);
 console.log("Local reset journal saved under "+join(homedir(),".aio-workspace-reset")+"; protect it as private data.");
 try{
  if(context.sync){
   gh(["variable","set","AIO_PROJECT_SYNC_ENABLED","--repo",target,"--body","false"]);
   const vars=JSON.parse(gh(["variable","list","--repo",target,"--json","name,value"]));assert(vars.some(v=>v.name==="AIO_PROJECT_SYNC_ENABLED"&&v.value==="false"),"Synchronization pause not verified");journal("automation-paused",{retainedApp:true});
  }
  const rechecked=inventoryPreview(context);assert(!rechecked.blockers.length&&resetDigest(rechecked)===digest,"Inventory or active run changed after pause; no resource deletion");
  assert(branchCommit(target,bootstrap).sha===context.head,"Bootstrap changed before reset");
  for(const x of preview.projects){
   const live=orgProjects(org);assert(live.all.some(p=>p.id===x.id&&p.title===x.name&&!p.public),"Project identity changed");
   const expected=preview.summaries.projects.find(p=>p.id===x.id),items=readResetProjectItems(x.id);
   assert(resetFixtureProjectItems(items,preview.fixtures,x.id)&&JSON.stringify(items)===JSON.stringify(expected.items),"Project item inventory changed");
   assert(resetActiveRuns(target).length===0&&branchCommit(target,bootstrap).sha===context.head,"Bootstrap activity changed");
   journal("delete-request",x);
   mutation("deleteProjectV2","DeleteProjectV2Input",{projectId:x.id},"clientMutationId");
   assert(!orgProjects(org).all.some(p=>p.id===x.id||p.title===x.name),"Project deletion not verified");
   journal("deleted",x);
  }
  for(const x of preview.repositories){
   const target=org+"/"+x.name,r=api("repos/"+target);
   verifyPrivateRepo(r,o,x.name,{id:x.id});
   const expected=preview.summaries.repositories.find(y=>y.id===x.id);
   assert(branchCommit(target,r).sha===expected.head,"Repository head changed");
   const issues=listRest("repos/"+target+"/issues?state=all");
   assert(JSON.stringify(issues.map(i=>({id:i.id,number:i.number,title:i.title,body:i.body,state:i.state,labels:i.labels.map(l=>l.name)})))===JSON.stringify(expected.issues),"Repository issues changed during reset");
   assert(listRest("repos/"+target+"/issues/comments").length===0&&listRest("repos/"+target+"/releases").length===0&&listRest("repos/"+target+"/tags").length===0&&listRest("repos/"+target+"/branches").length===1,"Repository acquired new content during reset");
   assert(resetActiveRuns(target).length===0,"Repository acquired an active Actions run");
   journal("delete-request",x);
   api("repos/"+target,"DELETE");
   assert(!inventory(org).some(r=>String(r.id)===x.id||same(r.name,x.name)),"Repository deletion not verified");
   journal("deleted",x);
  }
  for(const x of preview.teams){
   const endpoint="orgs/"+org+"/teams/"+encodeURIComponent(x.name),t=api(endpoint);
   assert(String(t.id)===x.id&&t.privacy==="secret","Team identity changed");
   const owner=verifiedResetOwner(o),members=listRest(endpoint+"/members"),reviewed=preview.summaries.teams.find(y=>y.id===x.id);
   assert(owner.id===preview.owner.id&&same(owner.login,preview.owner.login),"Reset owner changed");
   assert(resetTeamMembersAllowed(members,owner,o.allowOwnerOnlyTeams)&&JSON.stringify(resetMemberSnapshot(members))===JSON.stringify(reviewed.members)&&listRest(endpoint+"/repos").length===0,"Team membership changed or team acquired access");
   journal("delete-request",x);
   api(endpoint,"DELETE");
   assert(!listRest("orgs/"+org+"/teams").some(t=>String(t.id)===x.id||t.slug===x.name),"Team deletion not verified");
   journal("deleted",x);
  }
  assert(inventory(org).length===1&&listRest("orgs/"+org+"/teams").length===0&&orgProjects(org).all.length===0,"Reset final inventory mismatch");
  const latest=readState(o,bootstrap);assert(latest?.sha===state.sha,"Registry changed during reset");
  state=resetBootstrapFinish(o,bootstrap,context,state);
  journal("reset-completed",{bootstrapId:String(bootstrap.id)});
  console.log("RESET VERIFIED: bootstrap preserved; sample resources removed.");
  if(o.redeploy){preflightDeployment(o,bootstrap,plan,state);deployCompany(o,bootstrap,files,plan,state);journal("redeploy-completed",{bootstrapId:String(bootstrap.id)});if(context.sync)console.log("Synchronization remains paused; existing App must be rebound to the newly created repository IDs before reactivation.");}
 }catch(e){journal("stopped",{message:String(e.message??e)});throw Error("Reset/redeploy stopped. Do not retry blindly; reconcile local journal and live registry. "+e.message)}
}


// A complete known legacy or guarded bundle is required; never adopt mixed content.
export function syncGuardUpgradeState(tree,oldAssets,newAssets){
 const exact=assets=>[...assets].every(([p,content])=>tree.get(p)===blobSha(content));
 if(exact(newAssets))return "GUARDED";
 if(exact(oldAssets)&&[...newAssets.keys()].filter(p=>!oldAssets.has(p)).every(p=>!tree.has(p)))return "LEGACY";
 throw Error("Synchronization bundle is incomplete or differs from reviewed source");
}

// Versioned, byte-exact migration of the reviewed guarded synchronization workflow only.
// Keep the immutable source marker and all non-workflow bundle members unchanged.
const SYNC_WORKFLOW=".github/workflows/aio-project-sync.yml";
const SYNC_CHECKOUT_V1_BLOB="da2cd5a3b1aa87efda629b3c5aeb9cca1ff37ea1";
const CHECKOUT_V1="actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683";
const CHECKOUT_V2="actions/checkout@de0fac2e4500dabe0009e67214ff5f5447ce83dd";
export function syncCheckoutV2(content){
 if(typeof content!=="string"||blobSha(content)!==SYNC_CHECKOUT_V1_BLOB)return null;
 assert(content.split(CHECKOUT_V1).length===2,"Unexpected reviewed checkout count");
 return content.replace(CHECKOUT_V1,CHECKOUT_V2);
}
export function reviewedSyncWorkflow(content,actualSha){
 if(blobSha(content)===actualSha)return content;
 const upgraded=syncCheckoutV2(content);
 assert(upgraded!==null&&blobSha(upgraded)===actualSha,"Unknown or changed synchronization workflow");
 return upgraded;
}
export function syncCheckoutUpgradePlan(tree,legacy,guarded){
 const current=guarded.get(SYNC_WORKFLOW),v2=syncCheckoutV2(current);
 const next=new Map(guarded);
 if(v2!==null)next.set(SYNC_WORKFLOW,v2);
 const exact=assets=>[...assets].every(([p,c])=>tree.get(p)===blobSha(c));
 let status;
 if(exact(next))status=v2===null?"GUARDED":"CHECKOUT_V2";
 else if(exact(guarded))status="GUARDED";
 else if(legacy&&syncGuardUpgradeState(tree,legacy,guarded)==="LEGACY")status="LEGACY";
 else throw Error("Synchronization bundle is incomplete or differs from reviewed source");
 const changes=[...next].filter(([p,c])=>tree.get(p)!==blobSha(c)).map(([path,content])=>({path,mode:"100644",type:"blob",content}));
 assert(changes.length===(status==="LEGACY"?4:status==="GUARDED"&&v2!==null?1:0),"Unexpected checkout migration file set");
 return {status,assets:next,changes};
}

async function setupSynchronization(o,bootstrap,user){
 assert(isDisposableResetTarget(o)&&o.apply&&stdin.isTTY,"Interactive sandbox automation setup required");
 const target=o.organization+"/company-config",parent=branchCommit(target,bootstrap),tree=treeMap(target,parent.tree.sha),configPath="config/deployment/project-sync.json";
 const receipt=api("repos/"+target+"/contents/"+STATE_PATH+"?ref="+parent.sha);
 assert(receipt.encoding==="base64"&&receipt.sha===tree.get(STATE_PATH),"Installation receipt unavailable");
 const state=JSON.parse(Buffer.from(receipt.content,"base64").toString("utf8"));
 assert(state.schemaVersion===1&&state.organizationId===o.organizationId&&state.bootstrapId===String(bootstrap.id)&&state.prefix===o.prefix&&/^[a-f0-9]{40}$/.test(state.sourceCommit),"Installed receipt identity mismatch");
 const writers=listRest("repos/"+target+"/collaborators?affiliation=all");
 assert(writers.some(x=>String(x.id)===String(user.id)&&x.permissions?.admin===true)&&writers.every(x=>x.permissions&&(!x.permissions.push&&!x.permissions.maintain&&!x.permissions.admin||String(x.id)===String(user.id))),"Bootstrap has another writer or unknown permissions; no secret setup");
 const publisher=api("repos/"+SOURCE);assert(String(publisher.id)===SOURCE_ID&&publisher.full_name===SOURCE&&publisher.private===false,"Automation source identity mismatch");
 const guardPath="tools/workflow-execution-guard.mjs",guardSource=state.sourceCommit===LEGACY_INSTALL_SOURCE?DEFAULT_COMMIT:state.sourceCommit;
 const readPinned=(path,rev=guardSource)=>{
  const f=api("repos/"+SOURCE+"/contents/"+path+"?ref="+rev);
  assert(f.type==="file"&&f.encoding==="base64","Missing pinned automation source: "+path);
  const content=Buffer.from(f.content,"base64").toString("utf8");assert(blobSha(content)===f.sha,"Automation source hash mismatch");return content;
 };
 const pinned=["tools/run-automatic-project-sync.mjs","tools/automatic-project-sync.mjs","tools/product-state.mjs","tools/canonical-policy.mjs","tools/project-projection-plan.mjs","tools/project-projection-executor.mjs","starter/actions/aio-project-sync.yml"];
 const bundle=(paths,rev)=>new Map(paths.map(p=>[p.startsWith("starter/")?".github/workflows/aio-project-sync.yml":p,readPinned(p,rev)]));
 const guardedAssets=bundle([...pinned,guardPath,"tools/run-workflow-execution-guard.mjs"],guardSource);
 let assets=new Map(guardedAssets);
 const freshV2=syncCheckoutV2(assets.get(SYNC_WORKFLOW));if(freshV2!==null)assets.set(SYNC_WORKFLOW,freshV2);
 // Reviewed local activation helper update; retain the original installed source and workflow bundle.
 const originalActivation=readPinned("tools/activate-sandbox-project-sync.mjs");
 const activateCode=blobSha(originalActivation)==="b96c75acffbbacc952a95083efd057c7641b3e31"?readPinned("tools/activate-sandbox-project-sync.mjs","e617a407a4b921bd15d9986cd33f76d6bacce211"):originalActivation;
 const manifestCode=readPinned("tools/github-app-manifest.mjs");
 if(tree.has(configPath)){
  const oldAssets=state.sourceCommit===LEGACY_INSTALL_SOURCE?bundle(pinned,SYNC_COMMIT):null;
  const migration=syncCheckoutUpgradePlan(tree,oldAssets,guardedAssets);assets=migration.assets;
  if(migration.changes.length){
    assert(resetActiveRuns(target).length===0,"An active bootstrap Actions run must finish before guard upgrade");
    const config=api("repos/"+target+"/contents/"+configPath+"?ref="+parent.sha);
    assert(config.encoding==="base64"&&config.sha===tree.get(configPath),"Synchronization config identity mismatch");
    const cfg=JSON.parse(Buffer.from(config.content,"base64").toString("utf8"));
    assert(cfg.schemaVersion===1&&cfg.organization===o.organization&&cfg.organizationId===o.organizationId&&cfg.bootstrapId===String(bootstrap.id)&&cfg.sourceCommit===state.sourceCommit&&cfg.enabled===true&&cfg.apply===true&&Array.isArray(cfg.grants)&&cfg.grants.length===1,"Expected existing activated sandbox fixture");
    const g=cfg.grants[0],rb=state.repositories[g.repositoryKey],pb=state.projects[g.projectKey];
    assert(rb&&pb&&pb.repositoryNodeIds.includes(rb.nodeId)&&g.actorIds?.length===1&&g.actorIds[0]===String(user.id)&&id(g.issueId)&&id(g.issueNumber),"Existing grant scope mismatch");
    const issue=api("repos/"+o.organization+"/"+rb.name+"/issues/"+g.issueNumber);
    assert(String(issue.id)===g.issueId&&/^Synthetic acceptance fixture/.test(issue.body??""),"Existing fixture identity mismatch");
    const vars=()=>JSON.parse(gh(["variable","list","--repo",target,"--json","name,value"]));
    assert(vars().some(v=>v.name==="AIO_PROJECT_SYNC_ENABLED"&&v.value==="true"),"Expected active synchronization variable");
    const changes=migration.changes;
    console.log("Synchronization migration "+migration.status+" -> CHECKOUT_V2: "+changes.map(x=>x.path).join(", "));
    const rl=createInterface({input:stdin,output:stdout});let answer;
    try{answer=(await rl.question("Temporarily pause synchronization, install the reviewed bundle changes and resume with the existing App? [y/N] ")).trim()}finally{rl.close()}
    assert(/^y(es)?$/i.test(answer),"Guard upgrade declined");
    assert(branchCommit(target,bootstrap).sha===parent.sha&&resetActiveRuns(target).length===0,"Source or Actions inventory changed");
    gh(["variable","set","AIO_PROJECT_SYNC_ENABLED","--repo",target,"--body","false"]);
    assert(vars().some(v=>v.name==="AIO_PROJECT_SYNC_ENABLED"&&v.value==="false"),"Pause not verified");
    try{
     assert(resetActiveRuns(target).length===0&&branchCommit(target,bootstrap).sha===parent.sha,"Source or active run changed after pause");
     const t=api("repos/"+target+"/git/trees","POST",{base_tree:parent.tree.sha,tree:changes});
     verifyFiles(treeMap(target,t.sha),assets);
     const next=api("repos/"+target+"/git/commits","POST",{message:"Install reviewed synchronization guard / checkout v2 bundle",tree:t.sha,parents:[parent.sha]});
     assert(branchCommit(target,bootstrap).sha===parent.sha&&resetActiveRuns(target).length===0,"Concurrent bootstrap change");
     api("repos/"+target+"/git/refs/heads/"+encodeURIComponent(bootstrap.default_branch),"PATCH",{sha:next.sha,force:false});
     const end=branchCommit(target,bootstrap),verified=treeMap(target,end.tree.sha);
     assert(end.sha===next.sha&&verified.get(STATE_PATH)===tree.get(STATE_PATH)&&verified.get(configPath)===tree.get(configPath),"Upgrade receipt or original configuration changed");
     verifyFiles(verified,assets);
     gh(["variable","set","AIO_PROJECT_SYNC_ENABLED","--repo",target,"--body","true"]);
     assert(vars().some(v=>v.name==="AIO_PROJECT_SYNC_ENABLED"&&v.value==="true"),"Reactivation not verified");
     console.log("Guarded synchronization installed: "+end.sha+"; existing App, key and grant retained.");
    }catch(e){throw Error("Synchronization migration stopped after pause; inspect activation state and source before resuming. "+e.message)}
  }else verifyFiles(tree,assets);
  console.log("Existing synchronization setup detected. Reuse its App and secret; do not repeat deployment.");
 }else{
  for(const [p,content] of assets)if(tree.has(p))assert(tree.get(p)===blobSha(content),"Automation asset differs from reviewed source: "+p);
  const rb=state.repositories["shared-platform"],pb=state.projects.software;
  assert(rb?.role==="software"&&pb&&pb.repositoryNodeIds?.includes(rb.nodeId),"No registered software pilot resources");
  const dest=o.organization+"/"+rb.name,repo=api("repos/"+dest),org=api("orgs/"+o.organization);
  verifyPrivateRepo(repo,o,rb.name,rb);assert(repo.node_id===rb.nodeId,"Pilot repository node identity mismatch");
  const p=readProject(pb.id,org.node_id),structure=projectStructure(pb.id,org.node_id);
  assert(p.title===pb.title&&JSON.stringify(structure.repositories.nodes.map(x=>x.id).sort())===JSON.stringify([...pb.repositoryNodeIds].sort()),"Pilot Project link drift");
  const labels=["workflow:software","stage:backlog","type:task","product:sample-product"];
  const live=listRest("repos/"+dest+"/labels");assert(labels.every(n=>live.some(l=>l.name===n)),"Missing canonical pilot labels");
  const title="[AIO-AC-010] Automatic Project synchronization installer fixture";
  assert(!listRest("repos/"+dest+"/issues?state=all").some(i=>i.title===title),"Existing pilot fixture without a grant; reconcile existing receipt instead of duplicating it");
  assert(branchCommit(target,bootstrap).sha===parent.sha,"Bootstrap changed");
  const issue=api("repos/"+dest+"/issues","POST",{title,body:"Synthetic acceptance fixture. No customer or production data. Verify automatic Project membership, Status and Product.",labels});
  console.log("Pilot issue creation receipt: "+issue.id+" / #"+issue.number);
  const verified=api("repos/"+dest+"/issues/"+issue.number);
  assert(String(verified.id)===String(issue.id)&&verified.user?.id===user.id&&verified.state==="open"&&JSON.stringify(verified.labels.map(x=>x.name).sort())===JSON.stringify([...labels].sort()),"Pilot issue readback mismatch; do not retry creation");
  assets.set(configPath,pretty({schemaVersion:1,enabled:false,apply:false,organization:o.organization,organizationId:o.organizationId,bootstrapId:String(bootstrap.id),sourceCommit:state.sourceCommit,grants:[{repositoryKey:"shared-platform",projectKey:"software",issueNumber:String(verified.number),issueId:String(verified.id),actorIds:[String(user.id)]}]}));
  assert(branchCommit(target,bootstrap).sha===parent.sha,"Bootstrap changed; preserve pilot receipt");
  installFiles(target,bootstrap,assets);
  console.log("Synchronization workflow and private pilot grant deployed disabled.");
 }
 const load=source=>import("data:text/javascript;base64,"+Buffer.from(source,"utf8").toString("base64"));
 const {activateSync}=await load(activateCode),{registerApp,openBrowser}=await load(manifestCode);
 const result=await activateSync({org:o.organization,orgId:o.organizationId,bootId:String(bootstrap.id),registerApp,openBrowser,guarded:true});
 console.log("Synchronization setup: "+(result?.status??"DISPATCH_SUBMITTED")+". Verify actual Workflow outcome before claiming success.");
}

async function main(){
 assert(Number(process.versions.node.split(".")[0])>=20,"Node.js 20 or newer required");
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])assert(!process.env[k],"Remove token/debug environment overrides; use gh browser login.");
 let args=process.argv.slice(2);
 if(args.length===0)args=await interactiveArgs();
 const o=parseArgs(args);assert(o.organizationId!=="362847975"&&!same(o.organization,"Zhivixa"),"Do not install into the publisher organization.");const target=o.organization+"/company-config";
 const user=api("user"),member=api("user/memberships/orgs/"+o.organization);
 assert(member.state==="active"&&member.role==="admin"&&String(member.organization?.id)===o.organizationId&&same(member.organization?.login,o.organization),"Active organization owner and exact organization ID required");
 const repos=inventory(o.organization),matches=repos.filter(r=>same(r.name,"company-config"));
 assert(matches.length<=1,"Ambiguous bootstrap repository");
 let bootstrap;
 if(matches.length){
  assert(o.resumeRepositoryId&&String(matches[0].id)===o.resumeRepositoryId,"Existing company-config (ID "+matches[0].id+"); explicitly verify and bind with --resume-repository-id. No adoption.");
  bootstrap=api("repos/"+target);verifyRepo(bootstrap,o);
  if(!args.includes("--source-commit")){
   const head=branchCommit(target,bootstrap),tree=treeMap(target,head.tree.sha),marker="AIO-INSTALLATION.md";
   const f=api("repos/"+target+"/contents/"+marker+"?ref="+head.sha);
   assert(f.type==="file"&&f.encoding==="base64"&&f.sha===tree.get(marker),"Cannot verify installed source pin");
   const content=Buffer.from(f.content,"base64").toString("utf8");
   const match=content.match(/^Source: https:\/\/github\.com\/Zhivixa\/All-in-One-Workspace\/tree\/([a-f0-9]{40})$/m);
   assert(blobSha(content)===f.sha&&match,"Missing verified installation source pin; provide explicit source commit");
   o.sourceCommit=match[1];
  }
 }else assert(!o.resumeRepositoryId,"Bound repository missing; do not recreate");
 if(o.setupSync&&!o.deploy){
  assert(bootstrap,"Registered bootstrap required");
  console.log("Synchronization setup only; existing workspace resources will not be redeployed.");
  if(!o.apply){console.log("PLAN ONLY: no resources changed.");return}
  await setupSynchronization(o,bootstrap,user);return;
 }
 const files=readSource(o);
 const resetting=o.reset||o.redeploy;
 let state=(o.deploy||resetting)&&bootstrap?readState(o,bootstrap):null;
 const deployment=(o.deploy||resetting)?companyPlan(files,o):null;
 if(deployment){
  validateDeploymentAssets(files,deployment);
  if(files.has("tools/workflow-execution-guard.mjs")){
   const module=await import("data:text/javascript;base64,"+Buffer.from(files.get("tools/workflow-execution-guard.mjs"),"utf8").toString("base64"));
   assert(typeof module.workflowExecutionGuard==="function","Missing execution guard");deployment.guard=module.workflowExecutionGuard;
  }
  if(files.has("tools/canonical-policy.mjs")){
   const policy=JSON.parse(files.get("config/business-rules.json"));
   assert(policy.compatibleTemplateVersion===deployment.master.templateVersion,"Canonical policy version mismatch");
   // readSource already verifies each UTF-8 blob against the selected immutable Git commit.
   const module=await import("data:text/javascript;base64,"+Buffer.from(files.get("tools/canonical-policy.mjs"),"utf8").toString("base64"));
   deployment.canonical={module,policy};
   for(const r of deployment.company.repositories){
    const role=deployment.blueprint.repositoryRoles.find(x=>x.key===r.role);
    assert(Array.isArray(policy.roleAllowedTypes[role.key]),"Missing canonical role policy");
    if(role.key!=="company-config")repositoryPolicyAssets(deployment,role,r);
   }
  }
 }
 if(resetting){await runReset(o,bootstrap,files,deployment,state);return}
 if(state){
  for(const r of deployment.company.repositories.filter(r=>r.role!=="company-config")){const found=bindCheck(repos,state.data.repositories,r.key,r.name,x=>x.id);if(found)verifyPrivateRepo(api("repos/"+o.organization+"/"+r.name),o,r.name,state.data.repositories[r.key])}
 }
 if(o.deploy)preflightDeployment(o,bootstrap,deployment,state);
 const boundIds=new Set(Object.values(state?.data.repositories??{}).map(r=>r.id));
 const manifest=buildManifest(JSON.parse(files.get("examples/deployment-repositories.example.json")),o,member.organization.login,repos.filter(r=>!boundIds.has(String(r.id))),bootstrap?String(bootstrap.id):null);
 console.log("All-in-One Workspace | Bootstrap preview\nSigned in as: "+user.login+"\nTarget: "+target+" (organization ID "+o.organizationId+")\nSource: "+o.sourceCommit+"\nVisible repositories: "+repos.length+"\nFiles: "+(files.size+1));
 console.log(o.deploy?"Sample deployment plan (not applied until confirmed):":"Future private repository proposals (not created here):");
 for(const r of (deployment?.company.repositories??manifest.repositories))console.log("  "+r.name+" ["+r.role+"]");
 if(o.deploy){console.log("Projects: "+deployment.company.projects.map(p=>p.title).join(", "));console.log("Teams: "+deployment.blueprint.teams.map(t=>o.prefix+t.key).join(", "));console.log("Set organization base permission to none only if no unrelated repositories; grant role permissions on managed repositories; install read-only work-item audit workflows. No App credentials, invites or deletion.");}
 if(!o.apply){console.log("PLAN ONLY: no resources changed.");return}
 assert(stdin.isTTY,"Interactive administrator confirmation required");
 const rl=createInterface({input:stdin,output:stdout});let confirmation;
 try{confirmation=await rl.question("Type "+o.organization+"/"+o.organizationId+" to authorize "+(o.deploy?"sample workspace deployment":"bootstrap only")+": ")}finally{rl.close()}
 assert(confirmation===o.organization+"/"+o.organizationId,"Confirmation mismatch. No writes performed.");
 if(!bootstrap){
  const created=api("orgs/"+o.organization+"/repos","POST",{name:"company-config",private:true,auto_init:true,has_issues:true,has_wiki:false,description:"All-in-One Workspace private company configuration"});
  console.log("Creation receipt: repository ID "+created.id+". Keep this ID for reconciliation.");
  bootstrap=api("repos/"+target);verifyRepo(bootstrap,o);assert(String(bootstrap.id)===String(created.id),"Creation readback ID mismatch");
 }
 manifest.executionRepository.id=String(bootstrap.id);files.set("config/deployment/repositories.json",pretty(manifest));
 const parent=branchCommit(target,bootstrap),current=treeMap(target,parent.tree.sha);
 if(state)current.delete(STATE_PATH);
 const entries=additions(current,files);
 if(entries.length){
  const t=api("repos/"+target+"/git/trees","POST",{base_tree:parent.tree.sha,tree:entries});verifyFiles(treeMap(target,t.sha),files);
  const c=api("repos/"+target+"/git/commits","POST",{message:"Install reviewed All-in-One Workspace bootstrap",tree:t.sha,parents:[parent.sha]});
  assert(branchCommit(target,bootstrap).sha===parent.sha,"Concurrent branch change. Stop.");
  api("repos/"+target+"/git/refs/heads/"+encodeURIComponent(bootstrap.default_branch),"PATCH",{sha:c.sha,force:false});
 }
 const verified=api("repos/"+target);verifyRepo(verified,o);assert(String(verified.id)===String(bootstrap.id),"Target identity changed");
 const c=branchCommit(target,verified);verifyFiles(treeMap(target,c.tree.sha),files);
 console.log("BOOTSTRAP VERIFIED: https://github.com/"+target+"\nRepository ID: "+verified.id+"; commit: "+c.sha+"\nReview admin-only access. Do not enable App credentials yet.");
 if(o.runValidation){
  gh(["workflow","run","validate-company-template.yml","--repo",target,"--ref",verified.default_branch]);
  console.log("Validation requested (not verified): https://github.com/"+target+"/actions");
 }
 if(o.deploy)deployCompany(o,verified,files,deployment,state);
 if(o.setupSync)await setupSynchronization(o,verified,user);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1});

// Reuse fixed native installation primitives in the owner-operated product CLI.
export { api, gql, mutation, inventory, orgProjects, listRest, branchCommit, treeMap, verifyPrivateRepo, installFiles, configureLabels, readProject, ensureFields, configureProjectStructure, projectStructure };
