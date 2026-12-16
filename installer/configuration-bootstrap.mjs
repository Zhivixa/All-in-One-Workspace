#!/usr/bin/env node
// Install private system core, then optionally provision explicitly selected business resources through the owner CLI.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import {pathToFileURL} from "node:url";
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join,dirname} from "node:path";
const SOURCE="Zhivixa/All-in-One-Workspace",SOURCE_ID="1487068031";
const PIN="112de961e7ff2015da70ddf9205e7c87dfe58fe6";
const GUIDANCE_SOURCE="Zhivixa/ChatGPT",GUIDANCE_ID="1477138111",GUIDANCE_PIN="cc7eb893c7f9a02e4060a7660fbd9560e736f082";
const GUIDANCE_PREFIX="plugins/orax/workspace-integration/organization-guidance/";
const NAMES={config:"aio-workspace-config",assistant:"aio-workspace-ai-assistant"};
const check=(v,m)=>{if(!v)throw Error(m)};
const id=x=>/^[1-9][0-9]*$/.test(String(x??""));
const same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
const json=x=>JSON.stringify(x,null,2)+"\n";
const sha=s=>{const b=Buffer.from(s);return createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")};
export function parseConfigurationArgs(args){
 const o={apply:false},seen=new Set();
 for(let i=0;i<args.length;i++){
  const a=args[i];check(!seen.has(a),"Duplicate argument: "+a);seen.add(a);
  if(a==="--apply")o.apply=true;
  else if(a==="--organization"||a==="--organization-id"){check(i+1<args.length,"Missing argument value");o[a==="--organization"?"organization":"organizationId"]=args[++i]}
  else throw Error("Unsupported configuration-only option: "+a+". Legacy sample/reset tools are separate.");
 }
 check(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(o.organization??"")&&id(o.organizationId),"Organization and exact ID required");
 return o;
}
export function systemInventoryPlan(repos){
 check(Array.isArray(repos),"Incomplete inventory");
 check(!repos.some(r=>["company-config",...Object.values(NAMES)].some(n=>same(n,r.name))),"Existing legacy or system repository found. No adoption, duplicate install, automatic rename or overwrite; use a reviewed migration/recovery.");
 return Object.entries(NAMES).map(([key,name])=>({key,name,private:true,auto_init:true,has_issues:false,has_wiki:false}));
}
function gh(args,input){
 const r=spawnSync("gh",args,{encoding:"utf8",input:input===undefined?undefined:JSON.stringify(input),maxBuffer:32*1024*1024,timeout:90000,windowsHide:true});
 check(!r.error&&r.status===0,"GitHub CLI operation failed ("+args.slice(0,2).join(" ")+"); inspect recorded repository IDs before retrying.");
 return r.stdout.trim();
}
function api(p,method="GET",body){
 const args=["api","--hostname","github.com","--method",method,"-H","Accept: application/vnd.github+json","-H","X-GitHub-Api-Version: 2022-11-28",p];
 if(body!==undefined)args.push("--input","-");
 const r=gh(args,body);return r?JSON.parse(r):null;
}
function inventory(org){
 const r=JSON.parse(gh(["api","--hostname","github.com","--paginate","--slurp","orgs/"+org+"/repos?type=all&per_page=100"]));
 check(Array.isArray(r)&&r.every(Array.isArray),"Incomplete repository inventory");return r.flat();
}
function owner(o){
 const a=api("user"),m=api("user/memberships/orgs/"+o.organization),org=api("orgs/"+o.organization);
 check(m.state==="active"&&m.role==="admin"&&String(m.user?.id)===String(a.id)&&String(m.organization?.id)===o.organizationId&&String(org.id)===o.organizationId&&same(org.login,o.organization)&&!same(org.login,"Zhivixa")&&o.organizationId!=="362847975","Exact authorized organization owner required; publisher prohibited");
 check(org.default_repository_permission==="none","Organization base repository permission must already be None. Review in GitHub organization settings; installer will not change existing access.");
 return a;
}
function verifiedRepo(o,name,expected){
 const r=api("repos/"+o.organization+"/"+name);
 check(String(r.owner?.id)===o.organizationId&&same(r.owner?.login,o.organization)&&r.name===name&&r.private===true&&r.visibility==="private"&&!r.archived&&!r.fork&&r.permissions?.admin===true&&id(r.id)&&String(r.id)===String(expected),"Repository identity/visibility mismatch: "+name);
 return r;
}
function ref(r){return api("repos/"+r.full_name+"/git/ref/heads/"+encodeURIComponent(r.default_branch)).object.sha}
function tree(r,commit){const c=api("repos/"+r.full_name+"/git/commits/"+commit),t=api("repos/"+r.full_name+"/git/trees/"+c.tree.sha+"?recursive=1");check(!t.truncated,"Incomplete repository tree");return {sha:c.tree.sha,entries:new Map(t.tree.filter(x=>x.type!=="tree").map(x=>[x.path,x.sha]))}}
function install(r,files){
 const parent=ref(r),old=tree(r,parent);
 check([...old.entries.keys()].every(p=>p==="README.md"),"New repository changed before installation; stop without overwriting");
 const entries=[...files].map(([path,content])=>({path,mode:"100644",type:"blob",content}));
 const t=api("repos/"+r.full_name+"/git/trees","POST",{base_tree:old.sha,tree:entries});
 const c=api("repos/"+r.full_name+"/git/commits","POST",{message:"Install configuration-only All-in-One Workspace",tree:t.sha,parents:[parent]});
 check(ref(r)===parent,"Concurrent repository change; stop");
 api("repos/"+r.full_name+"/git/refs/heads/"+encodeURIComponent(r.default_branch),"PATCH",{sha:c.sha,force:false});
 check(ref(r)===c.sha,"Commit readback mismatch");const end=tree(r,c.sha);
 check([...files].every(([p,s])=>end.entries.get(p)===sha(s)),"Installed asset hash mismatch");
 return c.sha;
}
export function bundlePath(path){
 if(path.startsWith("plugins/"))return null;
 if(path==="config/workspace-modules.json"||path==="tools/workspace-runtime-settings.mjs"||path==="tools/workspace-assistant-distribution.mjs")return ["both","core/"+path];
 if(["tools/run-system-update-check.mjs","tools/run-system-update-automatic.mjs","tools/workspace-release-reader.mjs","tools/workspace-update-plan.mjs","tools/workspace-update-apply.mjs","tools/workflow-execution-guard.mjs","tools/run-workflow-execution-guard.mjs"].includes(path))return ["both","core/"+path];
 if(path==="starter/system/aio-system-update-check.yml")return ["both",".github/workflows/aio-system-update-check.yml"];
 if(["tools/workspace-business-setup.mjs","tools/workspace-document-policy.mjs","tools/run-workspace-document-center.mjs","tools/run-workspace-document-index.mjs","docs/business-first-setup.md"].includes(path))return ["config","core/"+path];
 if(path==="starter/system/aio-workspace-sync.yml")return ["config",".github/workflows/aio-workspace-sync.yml"];
 if(path==="starter/system/aio-workspace-request-preview.yml")return ["config",".github/workflows/aio-workspace-request-preview.yml"];
 if(path==="starter/system/aio-workspace-access.yml")return ["config",".github/workflows/aio-workspace-access.yml"];
 if(["tools/workspace-access-event.mjs","tools/workspace-access-broker.mjs","tools/run-workspace-access-gateway.mjs","tools/run-workspace-access-activation.mjs","tools/workspace-access-policy.mjs","tools/workspace-access-native.mjs","tools/run-workspace-access.mjs","docs/access-administration.md"].includes(path))return ["config","core/"+path];
 if(path==="starter/system/aio-workspace-provisioning.yml")return ["config",".github/workflows/aio-workspace-provisioning.yml"];
 if(/^config\/[^/]+\.json$/.test(path)||/^starter\/(issue-forms|repository-roles)\//.test(path)||["starter/checklists.md","docs/adr-002-configuration-only-installation.md","docs/generation-2-operations.md","docs/provisioning-gateway.md","tools/issue-policy.mjs","tools/canonical-policy.mjs","tools/workspace-provisioning-plan.mjs","tools/workspace-provisioning-executor.mjs","tools/workspace-request-intake.mjs","tools/run-workspace-request-preview.mjs","tools/workspace-gateway-policy.mjs","tools/workspace-gateway-broker.mjs","tools/workspace-gateway-event.mjs","tools/run-workspace-gateway.mjs","tools/run-workspace-gateway-activation.mjs","tools/workspace-runtime-settings.mjs","tools/run-workspace-runtime-config.mjs","tools/run-workspace-assistant-publish.mjs","docs/repository-driven-assistant.md","starter/ci/dotnet-ci.yml","docs/runtime-configuration.md","docs/modular-assistant.md","docs/quick-start.md","docs/administrator-installation.md","docs/user-guideline.md","docs/installer-release-candidate.md","tools/workspace-native.mjs","tools/run-workspace-provisioning.mjs","tools/workspace-owner-pilot.mjs","tools/run-workspace-acceptance.mjs","docs/production-acceptance.md","tools/workspace-sync-policy.mjs","tools/run-workspace-sync-scope.mjs","tools/run-workspace-sync.mjs","tools/project-projection-executor.mjs","tools/github-app-manifest.mjs","tools/workspace-app-scope.mjs","tools/run-workspace-app-activation.mjs","tools/run-workspace-update-apply.mjs"].includes(path))return ["config","core/"+path];
 return null;
}
export function guidancePath(path){
 if(!path.startsWith(GUIDANCE_PREFIX))return null;
 const rel=path.slice(GUIDANCE_PREFIX.length);
 return /^(skills|references)\/[a-zA-Z0-9_.\/-]+\.(md|json)$/.test(rel)&&!rel.split("/").some(s=>!s||s==="."||s==="..")?"core/"+rel:null;
}
function loadGuidance(result){
 const source=api("repos/"+GUIDANCE_SOURCE);check(String(source.id)===GUIDANCE_ID&&source.full_name===GUIDANCE_SOURCE&&!source.private,"Guidance publisher identity mismatch");
 const c=api("repos/"+GUIDANCE_SOURCE+"/git/commits/"+GUIDANCE_PIN);check(c.sha===GUIDANCE_PIN,"Guidance pin mismatch");
 const t=api("repos/"+GUIDANCE_SOURCE+"/git/trees/"+c.tree.sha+"?recursive=1");check(!t.truncated,"Incomplete guidance tree");
 let count=0;for(const e of t.tree){if(e.type==="tree")continue;const dest=guidancePath(e.path);if(!dest)continue;
  check(e.type==="blob"&&e.mode==="100644"&&e.size<=1000000&&!result.has(dest),"Invalid guidance asset: "+e.path);
  const b=api("repos/"+GUIDANCE_SOURCE+"/git/blobs/"+e.sha);check(b.encoding==="base64","Unsupported guidance encoding");
  const s=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(Buffer.from(b.content,"base64"));check(sha(s)===e.sha,"Guidance blob mismatch");result.set(dest,s);count++;
 }check(count===61,"Unexpected guidance asset inventory");
}
function bundles(){
 const source=api("repos/"+SOURCE);check(String(source.id)===SOURCE_ID&&source.full_name===SOURCE&&!source.private,"Publisher identity mismatch");
 const c=api("repos/"+SOURCE+"/git/commits/"+PIN);check(c.sha===PIN,"Source pin mismatch");
 const t=api("repos/"+SOURCE+"/git/trees/"+c.tree.sha+"?recursive=1");check(!t.truncated,"Incomplete publisher tree");
 const result={config:new Map(),assistant:new Map()};
 for(const e of t.tree){
  if(e.type==="tree")continue;const dest=bundlePath(e.path);if(!dest)continue;
  check(e.type==="blob"&&e.mode==="100644"&&e.size<=1000000,"Unsupported source asset: "+e.path);
  const b=api("repos/"+SOURCE+"/git/blobs/"+e.sha);check(b.encoding==="base64","Unsupported source encoding");
  const s=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(Buffer.from(b.content,"base64"));check(sha(s)===e.sha,"Source blob hash mismatch");
  if(dest[0]==="both")for(const k of ["config","assistant"])result[k].set(dest[1],s);
  else result[dest[0]].set(dest[1],s);
 }
 loadGuidance(result.assistant);
 for(const p of ["core/config/system-installation.json","core/config/project-templates.json","core/config/workspace-template.json","core/config/product-template.json","core/tools/workspace-provisioning-plan.mjs","core/tools/workspace-business-setup.mjs","core/tools/workspace-document-policy.mjs","core/tools/run-workspace-document-center.mjs","core/tools/run-workspace-access.mjs","core/tools/workspace-access-policy.mjs","core/tools/workspace-access-native.mjs","core/docs/access-administration.md","core/tools/run-workspace-access-gateway.mjs","core/tools/run-workspace-access-activation.mjs","core/tools/workspace-access-event.mjs","core/tools/workspace-access-broker.mjs",".github/workflows/aio-workspace-access.yml"])check(result.config.has(p),"Missing required configuration: "+p);
 check(!result.assistant.has("core/bootstrap-plugin/plugin.json")&&!result.assistant.has("core/plugin.json")&&result.assistant.has("core/references/repository-manifest.json")&&result.assistant.has("core/references/skill-index.json")&&result.assistant.has("core/config/workspace-modules.json")&&result.config.has("core/tools/run-workspace-assistant-publish.mjs")&&result.config.has("core/tools/run-workspace-provisioning.mjs")&&result.config.has("core/tools/workspace-owner-pilot.mjs")&&result.config.has("core/tools/run-workspace-acceptance.mjs")&&result.config.has("core/docs/production-acceptance.md")&&result.config.has(".github/workflows/aio-workspace-sync.yml")&&result.config.has(".github/workflows/aio-workspace-request-preview.yml")&&result.config.has(".github/workflows/aio-workspace-provisioning.yml")&&result.config.has("core/tools/run-workspace-gateway-activation.mjs")&&result.config.has("core/tools/workspace-runtime-settings.mjs")&&result.config.has("core/tools/run-workspace-runtime-config.mjs")&&result.config.has("core/tools/workspace-request-intake.mjs")&&["config","assistant"].every(k=>result[k].has(".github/workflows/aio-system-update-check.yml")&&result[k].has("core/tools/run-system-update-automatic.mjs")),"Incomplete generation 2 package");
 return result;
}
async function ask(prompt){const r=createInterface({input:stdin,output:stdout});try{return (await r.question(prompt)).trim()}finally{r.close()}}
async function withTools(files,callback){
 const temp=mkdtempSync(join(tmpdir(),"aio-business-setup-"));
 try{for(const [p,content] of files.config){if(!/^core\/tools\/[a-z0-9-]+\.mjs$/.test(p))continue;writeFileSync(join(temp,p.split("/").at(-1)),content,{mode:0o600})}return await callback(temp)}finally{rmSync(temp,{recursive:true,force:true})}
}
async function main(){
 check(Number(process.versions.node.split(".")[0])>=20,"Node 20+ required");
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Remove token/debug environment overrides");
 let args=process.argv.slice(2);
 if(!args.length){
  check(stdin.isTTY,"Interactive terminal required");
  const auth=spawnSync("gh",["auth","status","--hostname","github.com","--active"],{encoding:"utf8"});
  if(auth.status!==0){
   const login=spawnSync("gh",["auth","login","--hostname","github.com","--web","--scopes","repo,read:org,workflow,admin:org"],{stdio:"inherit",env:{...process.env,GH_PROMPT_DISABLED:"1"}});
   check(login.status===0,"GitHub authentication incomplete");
  }
  const organization=await ask("GitHub organization to install into (e.g. example-sandbox). Enter its login, not a URL (required; no default): ");
  check(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(organization),"Invalid organization");
  const m=api("user/memberships/orgs/"+organization);args=["--organization",organization,"--organization-id",String(m.organization?.id),"--apply"];
 }
 const o=parseConfigurationArgs(args),actor=owner(o);const plan=systemInventoryPlan(inventory(o.organization)),files=bundles();
 const policy=JSON.parse(files.config.get("core/config/system-installation.json"));
 check(policy.repositories.config===NAMES.config&&policy.repositories.assistant===NAMES.assistant&&policy.installation.createOperationalResources===false,"Unexpected system policy");
 console.log("CONFIGURATION-ONLY PREVIEW | "+o.organization+" ("+o.organizationId+")\n"+plan.map(p=>p.name+" — private").join("\n")+"\nOperational resources: 0; no projects, teams, tasks or products. Source: "+PIN);
 if(!o.apply){console.log("PLAN ONLY: no writes");return}
 check(stdin.isTTY,"Interactive confirmation required");
 const runtimeModule=await import("data:text/javascript;base64,"+Buffer.from(files.config.get("core/tools/workspace-runtime-settings.mjs")).toString("base64"));
 const {runtimeSettings,askRunner,askModules,runnerVariable,verifyRegisteredRunner,validateModuleCatalog}=runtimeModule;
 const catalog=validateModuleCatalog(JSON.parse(files.config.get("core/config/workspace-modules.json")));
 check(files.config.get("core/config/workspace-modules.json")===files.assistant.get("core/config/workspace-modules.json"),"Module catalog mismatch");
 const planName=api("orgs/"+o.organization).plan?.name??"unknown";
 console.log("Organization plan: "+planName+" (Free supports Standard; Enhanced requires private environment support).");
 const security=(await ask("Security mode — how should optional automation credentials be protected?\n  S = Standard: repository secrets; works on GitHub Free and paid plans.\n  E = Enhanced: environment secrets; requires private environment support on your plan.\n  Press Enter for S (Standard, default).\n  Your choice (S/E): ")).toLowerCase()||"s";
 check(["s","e"].includes(security),"Choose S or E");
 check(security!=="e"||!["free"].includes(planName.toLowerCase()),"Enhanced private environment unsupported on Free; choose Standard");
 const defs=JSON.parse(files.config.get("core/config/project-templates.json")),product=JSON.parse(files.config.get("core/config/product-template.json")),blueprint=JSON.parse(files.config.get("core/config/company-blueprint.json")),master=JSON.parse(files.config.get("core/config/workspace-template.json"));
 const setup=await import("data:text/javascript;base64,"+Buffer.from(files.config.get("core/tools/workspace-business-setup.mjs")).toString("base64"));
 const yes=async(p,defaultYes=false)=>{const a=(await ask(p+"\n  Y = Yes; N = No. Press Enter for "+(defaultYes?"Yes (default)":"No (default)")+".\n  Your choice: ")).toLowerCase();check(["","y","yes","n","no"].includes(a),"Choose yes or no");return a?["y","yes"].includes(a):defaultYes};
 const requests=await yes("Create your initial products and business projects during installation?\n  Yes = choose products and projects now. No = install the core only (you can add them later).")?await setup.askBusinessSetup(ask,defs,product):[];
 const createCenter=await yes("Create the private company Document Center now?\n  Yes = create a central home for company documents and authorized document discovery.\n  No = skip the center; create it later. No public help is published.",true);
 const initial=await withTools(files,async temp=>{
  const planner=await import(pathToFileURL(join(temp,"workspace-provisioning-plan.mjs")).href);
  const result=planner.previewInitialRequests(defs,product,blueprint,master,requests);
  const repos=inventory(o.organization),names=result.flatMap(x=>x.projects.map(y=>y.repository));
  if(createCenter)names.push("document-center");
  check(new Set(names).size===names.length&&names.every(name=>!repos.some(r=>same(r.name,name))),"Initial repository name collision; stop before installation");
  if(requests.length){const native=await import(pathToFileURL(join(temp,"workspace-native.mjs")).href);const existing=native.orgProjects(o.organization);check(result.every(x=>x.projects.every(p=>!existing.all.some(q=>same(q.title,p.title)))),"Initial Project title collision; stop before installation")}
  return result;
 });
 console.log("Business setup preview (private only): "+json({productsAndProjects:initial,documentCenter:createCenter,publicHelp:"not created; explicit later publication required"}));
 let modules=setup.suggestedModules(requests,defs,product,catalog);
 console.log("Suggested optional management modules: "+(modules.join(", ")||"none")+"; core management is included. This does not grant permissions.");
 if(await yes("Customize optional management modules?\n  Yes = review and change each optional capability. No = keep the suggested selection. Core management remains included."))modules=await askModules(ask,modules,catalog);
 console.log("Capabilities can be changed later by the administrator without reinstalling.");
 const automation=await askRunner(ask,"Automation"),cicd=modules.includes("cicd-management")?await askRunner(ask,"CI/CD"):null;
 const runtime=runtimeSettings({securityMode:security==="e"?"enhanced":"standard",automation,cicd,modules},catalog);
 console.log("Runtime settings (no credentials): "+json(runtime));
 check(await ask("Type "+o.organization+"/"+o.organizationId+" to approve creating the two private system repositories. Exact text required; Enter alone cancels: ")===o.organization+"/"+o.organizationId,"Confirmation mismatch");
 owner(o);systemInventoryPlan(inventory(o.organization));
 const receipts={};
 for(const p of plan){
  owner(o);check(!inventory(o.organization).some(r=>same(r.name,p.name)),"Concurrent repository collision");
  const {key,...body}=p,created=api("orgs/"+o.organization+"/repos","POST",body);
  console.log("SYSTEM REPOSITORY CREATED: "+p.name+" ID "+created.id+"; preserve this receipt");
  const r=verifiedRepo(o,p.name,created.id);receipts[key]={id:String(r.id),nodeId:r.node_id,name:r.name,commit:null};
 }
 const cfg=receipts.config,assistant=receipts.assistant;
 const registry={schemaVersion:2,organization:o.organization,organizationId:o.organizationId,systemRepositories:{config:{id:cfg.id,nodeId:cfg.nodeId,name:cfg.name},assistant:{id:assistant.id,nodeId:assistant.nodeId,name:assistant.name}},repositories:{},projects:{},products:{},teams:{}};
 for(const k of ["config","assistant"]){
  const f=files[k];f.set("installed-version.json",json({schemaVersion:2,version:policy.version,sourceCommit:PIN,repositoryKind:k,organizationId:o.organizationId,repositoryId:receipts[k].id,distribution:"candidate"}));
  f.set("update-policy.json",json(policy.updates));
  f.set("custom/README.md","# Organization-owned customizations\nPreserved by future managed updates.\n");
  f.set("README.md","# "+receipts[k].name+"\nPrivate All-in-One Workspace system repository. Managed files are under core/. Do not store credentials here.\n"+(k==="assistant"?"\nOrganization-owned policy and guidance only. Use the independently installed ORAX plugin and the administrator-approved organization/repository identity. No plugin package is distributed here.\n":""));
 }
 files.config.set("custom/runtime-settings.json",json(runtime));files.config.set("registry/resources.json",json(registry));files.config.set("registry/request-policy.json",json({schemaVersion:1,enabled:true,organizationId:o.organizationId,configRepositoryId:cfg.id,submitterIds:[String(actor.id)],mode:"preview-only"}));files.config.set("catalog/README.md","# Organization catalog\nEmpty on installation. Provision only on approved request.\n");
 files.assistant.set("custom/assistant-policy.json",json({schemaVersion:1,organizationId:o.organizationId,repositoryId:assistant.id,enabled:true,enabledModules:runtime.modules,updatePreference:"follow-approved",customSkills:{}}));
 files.assistant.set("custom/README.md","# Organization-owned Assistant customizations\nPreserved during updates. Do not modify managed core files. Use custom/assistant-policy.json for approved, user-readable settings; no secrets or private operational data. Organization policy does not grant additional access. No plugin package is distributed.\n");
 for(const k of ["assistant","config"]){owner(o);const r=verifiedRepo(o,receipts[k].name,receipts[k].id);receipts[k].commit=install(r,files[k]);console.log("SYSTEM REPOSITORY VERIFIED: "+r.full_name+" "+receipts[k].commit)}
 const target=o.organization+"/"+cfg.name;
 const set=(name,value)=>gh(["variable","set",name,"--repo",target,"--body",value]);
 owner(o);
 set("AIO_RUNTIME_READY","false");
 set("AIO_SECURITY_MODE",runtime.securityMode);
 set("AIO_AUTOMATION_RUNNER",runnerVariable(runtime.automation));
 set("AIO_CICD_RUNNER",runnerVariable(runtime.cicd));
 let ready=runtime.automation.mode==="hosted";
 if(!ready){
  console.log("Register the dedicated Linux runner at https://github.com/"+target+"/settings/actions/runners/new . Use label "+runtime.automation.labels[2]+". A runner connects outbound to GitHub; host reference is inventory only.");
  if(/^y(es)?$/i.test(await ask("Is your self-hosted Linux runner already registered and online?\n  Y = check the runner now and enable runtime if verified.\n  N = finish runner setup later; automation stays disabled.\n  Press Enter for N (No, default).\n  Your choice: "))){
   try{
    const pages=JSON.parse(gh(["api","--hostname","github.com","--paginate","--slurp","repos/"+target+"/actions/runners?per_page=100"]));
    check(Array.isArray(pages)&&pages.every(p=>Array.isArray(p.runners)),"Incomplete runner inventory");verifyRegisteredRunner(pages.flatMap(p=>p.runners),runtime.automation);ready=true;
   }catch(e){console.log("Runner not verified: "+e.message+"; runtime remains disabled. Finish setup with run-workspace-runtime-config.mjs --apply.")}
  }
 }
 if(ready)set("AIO_RUNTIME_READY","true");
 const vars=Object.fromEntries(JSON.parse(gh(["variable","list","--repo",target,"--json","name,value"])).map(v=>[v.name,v.value]));
 check(vars.AIO_RUNTIME_READY===String(ready)&&vars.AIO_SECURITY_MODE===runtime.securityMode&&vars.AIO_AUTOMATION_RUNNER===runnerVariable(runtime.automation)&&vars.AIO_CICD_RUNNER===runnerVariable(runtime.cicd),"Runtime variable readback failed; inspect installation before retry");
 console.log("ORGANIZATION POLICY: "+o.organization+"/"+assistant.name+"; organization ID "+o.organizationId+"; repository ID "+assistant.id+". Use independently installed ORAX. No Workspace plugin is distributed or installed.");
 console.log("CONFIGURATION-ONLY INSTALL VERIFIED: two private system repositories, empty operational registry. Runtime "+(ready?"READY":"PENDING RUNNER")+". No Marketplace integration.");
 if(!ready)console.log("Activate Apps after runner verification. If CI/CD is enabled, its preference is saved; register a separate build runner when a software repository is available.");
 if(createCenter||requests.length){
  console.log("Starting the separately approved business setup. Each native write requires its own displayed digest. No public content or permissions are created.");
  await withTools(files,async temp=>{
   const execute=(script,args)=>{
    const result=spawnSync(process.execPath,[join(temp,script),o.organization,o.organizationId,cfg.id,...args],{stdio:"inherit",windowsHide:true});
    check(!result.error&&result.status===0,"Core installation preserved; business setup incomplete. Inspect recovery receipts; do not reinstall or replay blindly.");
   };
   if(createCenter)execute("run-workspace-document-center.mjs",["internal","--apply"]);
   for(let i=0;i<requests.length;i++){const p=join(temp,"request-"+i+".json");writeFileSync(p,json(requests[i]),{mode:0o600});execute("run-workspace-provisioning.mjs",[p,...(/-sandbox$/i.test(o.organization)?[]:["--owner-pilot"]),"--apply"])}
  });
  console.log("INITIAL BUSINESS SETUP VERIFIED. Public help remains opt-in.");
 }
 if(ready&&/-sandbox$/i.test(o.organization)&&/^y(es)?$/i.test(await ask("Set up the private synchronization GitHub App now?\n  Y = configure synchronization between registered work items and Projects.\n  N = skip App setup for now; core installation remains available.\n  Press Enter for N (No, default).\n  Your choice: "))){
  const temp=mkdtempSync(join(tmpdir(),"aio-workspace-app-"));
  try{
   const needed=["workspace-native.mjs","github-app-manifest.mjs","workspace-app-scope.mjs","workspace-sync-policy.mjs","run-workspace-app-activation.mjs"];
   for(const p of needed){const content=files.config.get("core/tools/"+p);check(typeof content==="string","Missing reviewed activation helper");writeFileSync(join(temp,p),content,{mode:0o600})}
   const result=spawnSync(process.execPath,[join(temp,"run-workspace-app-activation.mjs"),o.organization,o.organizationId,cfg.id,"--apply"],{stdio:"inherit",windowsHide:true});
   check(!result.error&&result.status===0,"System repositories installed; App activation incomplete. Preserve the existing App and repository IDs; do not reinstall.")
  }finally{rmSync(temp,{recursive:true,force:true})}
 }
 if(ready&&/-sandbox$/i.test(o.organization)&&/^y(es)?$/i.test(await ask("Configure the separate provisioning GitHub App now?\n  Y = configure the App for approved resource-creation requests using your selected security mode.\n  N = skip for now; use the approved local owner procedure when needed.\n  Press Enter for N (No, default).\n  Your choice: "))){
  const temp=mkdtempSync(join(tmpdir(),"aio-workspace-gateway-"));
  try{
   const needed=["workspace-native.mjs","workspace-gateway-policy.mjs","workspace-gateway-broker.mjs","workspace-runtime-settings.mjs","run-workspace-gateway-activation.mjs"];
   for(const p of needed){const content=files.config.get("core/tools/"+p);check(typeof content==="string","Missing reviewed gateway helper");writeFileSync(join(temp,p),content,{mode:0o600})}
   const result=spawnSync(process.execPath,[join(temp,"run-workspace-gateway-activation.mjs"),o.organization,o.organizationId,cfg.id,"--apply"],{stdio:"inherit",windowsHide:true});
   check(!result.error&&result.status===0,"Core installation preserved; gateway activation incomplete. Inspect existing App/environment and repository IDs before retrying.")
  }finally{rmSync(temp,{recursive:true,force:true})}
 }
 console.log("Core installation complete. Live gateway, synchronization and signed update acceptance remain candidate gates.");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error("STOPPED: "+e.message);process.exitCode=1});
