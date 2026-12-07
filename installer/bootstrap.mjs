#!/usr/bin/env node
// Shared, local-only installer for PowerShell and Bash. No ChatGPT dependency.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {pathToFileURL} from "node:url";
import {stdin,stdout} from "node:process";

const SOURCE="Zhivixa/All-in-One-Workspace";
const SOURCE_ID="1487068031";
const DEFAULT_COMMIT="c1b57956db1480dfbcfd033e6fd06316d710d810";
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const same=(a,b)=>typeof a==="string"&&typeof b==="string"&&a.toLowerCase()===b.toLowerCase();
const id=x=>/^[1-9][0-9]*$/.test(String(x??""));
const pretty=x=>JSON.stringify(x,null,2)+"\n";
export function parseArgs(args){
 const opts={sourceCommit:DEFAULT_COMMIT,prefix:"aio-poc-",apply:false,runValidation:false};
 const names={"--organization":"organization","--organization-id":"organizationId","--source-commit":"sourceCommit","--prefix":"prefix","--resume-repository-id":"resumeRepositoryId"};
 const seen=new Set();
 for(let i=0;i<args.length;i++){
  const key=args[i];assert(!seen.has(key),"Duplicate argument: "+key);seen.add(key);
  if(key==="--apply")opts.apply=true;
  else if(key==="--run-validation")opts.runValidation=true;
  else {assert(Object.hasOwn(names,key)&&i+1<args.length,"Unknown or incomplete argument: "+key);opts[names[key]]=args[++i]}
 }
 assert(/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(opts.organization??""),"Valid --organization required");
 assert(id(opts.organizationId),"Verified --organization-id required");
 assert(/^[a-f0-9]{40}$/.test(opts.sourceCommit),"Pinned --source-commit required");
 assert(/^[a-z0-9]+(?:-[a-z0-9]+)*-$/.test(opts.prefix),"Isolation prefix required");
 assert(!opts.resumeRepositoryId||id(opts.resumeRepositoryId),"Invalid resume ID");
 assert(!opts.runValidation||opts.apply,"--run-validation requires --apply");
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
  ghInteractive(["auth","login","--hostname","github.com","--web","--scopes","repo,read:org,workflow"]);
 }else{
  console.log("Using the existing GitHub CLI session.");
 }
 // Read status without displaying or retrieving a token. Refresh only when necessary.
 const current=spawnSync("gh",["auth","status","--hostname","github.com","--active"],{encoding:"utf8",windowsHide:true});
 const statusText=(current.stdout??"")+"\n"+(current.stderr??"");
 const scopes=statusText.match(/Token scopes:\s*([^\r\n]+)/i)?.[1]??"";
 const granted=new Set(scopes.replace(/['"]/g,"").split(",").map(s=>s.trim()));
 if(current.status!==0||!["repo","read:org","workflow"].every(s=>granted.has(s)||s==="read:org"&&granted.has("admin:org"))){
  console.log("Authorize the repository, organization and workflow scopes if requested.");
  ghInteractive(["auth","refresh","--hostname","github.com","--scopes","repo,read:org,workflow"]);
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
  }
  // Default interactive path prints the full plan and then requests exact target confirmation.
  options.push("--apply","--run-validation");
  return options;
 }finally{rl.close()}
}

async function main(){
 assert(Number(process.versions.node.split(".")[0])>=20,"Node.js 20 or newer required");
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])assert(!process.env[k],"Remove token/debug environment overrides; use gh browser login.");
 let args=process.argv.slice(2);
 if(args.length===0)args=await interactiveArgs();
 const o=parseArgs(args);const target=o.organization+"/company-config";
 const user=api("user"),member=api("user/memberships/orgs/"+o.organization);
 assert(member.state==="active"&&member.role==="admin"&&String(member.organization?.id)===o.organizationId&&same(member.organization?.login,o.organization),"Active organization owner and exact organization ID required");
 const repos=inventory(o.organization),matches=repos.filter(r=>same(r.name,"company-config"));
 assert(matches.length<=1,"Ambiguous bootstrap repository");
 let bootstrap;
 if(matches.length){
  assert(o.resumeRepositoryId&&String(matches[0].id)===o.resumeRepositoryId,"Existing company-config (ID "+matches[0].id+"); explicitly verify and bind with --resume-repository-id. No adoption.");
  bootstrap=api("repos/"+target);verifyRepo(bootstrap,o);
 }else assert(!o.resumeRepositoryId,"Bound repository missing; do not recreate");
 const files=readSource(o);
 const manifest=buildManifest(JSON.parse(files.get("examples/deployment-repositories.example.json")),o,member.organization.login,repos,bootstrap?String(bootstrap.id):null);
 console.log("All-in-One Workspace | Bootstrap preview\nSigned in as: "+user.login+"\nTarget: "+target+" (organization ID "+o.organizationId+")\nSource: "+o.sourceCommit+"\nVisible repositories: "+repos.length+"\nFiles: "+(files.size+1));
 console.log("Future private repository proposals (not created here):");for(const r of manifest.repositories)console.log("  "+r.name+" ["+r.role+"]");
 if(!o.apply){console.log("PLAN ONLY: no resources changed.");return}
 assert(stdin.isTTY,"Interactive administrator confirmation required");
 const rl=createInterface({input:stdin,output:stdout});let confirmation;
 try{confirmation=await rl.question("Type "+o.organization+"/"+o.organizationId+" to authorize bootstrap only: ")}finally{rl.close()}
 assert(confirmation===o.organization+"/"+o.organizationId,"Confirmation mismatch. No writes performed.");
 if(!bootstrap){
  const created=api("orgs/"+o.organization+"/repos","POST",{name:"company-config",private:true,auto_init:true,has_issues:true,has_wiki:false,description:"All-in-One Workspace private company configuration"});
  console.log("Creation receipt: repository ID "+created.id+". Keep this ID for reconciliation.");
  bootstrap=api("repos/"+target);verifyRepo(bootstrap,o);assert(String(bootstrap.id)===String(created.id),"Creation readback ID mismatch");
 }
 manifest.executionRepository.id=String(bootstrap.id);files.set("config/deployment/repositories.json",pretty(manifest));
 const parent=branchCommit(target,bootstrap),current=treeMap(target,parent.tree.sha),entries=additions(current,files);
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
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1});
