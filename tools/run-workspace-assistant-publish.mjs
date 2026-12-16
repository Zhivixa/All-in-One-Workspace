#!/usr/bin/env node
// Owner-controlled user-visible projection. No privilege grants or secret copies.
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import * as n from "./workspace-native.mjs";
import {runtimeSettings,validateModuleCatalog} from "./workspace-runtime-settings.mjs";
import {assistantPolicy,validateAssistantManifest,validateSkillIndex} from "./workspace-assistant-distribution.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},pretty=x=>JSON.stringify(x,null,2)+"\n";
export function inspectPublication(org,orgId,configId,expectedActor){
 const {actor}=n.verifyOwner(org,orgId,expectedActor),actorId=String(actor.id),target=org+"/aio-workspace-config",config=n.api("repos/"+target);
 n.verifyPrivateRepo(config,{organization:org,organizationId:orgId},"aio-workspace-config",{id:configId});n.ownerOnlyRepository(target,actorId);
 const parent=n.branchCommit(target,config),get=p=>n.readBoundJson(target,p,parent.sha),registry=get("registry/resources.json"),cv=get("installed-version.json");
 check(registry.schemaVersion===2&&registry.organization===org&&registry.organizationId===orgId&&registry.systemRepositories.config.id===configId&&registry.systemRepositories.config.nodeId===config.node_id&&cv.repositoryId===configId&&cv.organizationId===orgId&&cv.repositoryKind==="config","Config identity mismatch");
 const b=registry.systemRepositories.assistant,r=n.api("repos/"+org+"/aio-workspace-ai-assistant");n.verifyPrivateRepo(r,{organization:org,organizationId:orgId},"aio-workspace-ai-assistant",b);check(r.node_id===b.nodeId,"Assistant identity drift");
 n.assistantReadOnlyAudience(r.full_name,actorId);
 const ah=n.branchCommit(r.full_name,r),read=p=>n.readBoundJson(r.full_name,p,ah.sha),av=read("installed-version.json");
 check(av.repositoryId===String(r.id)&&av.organizationId===orgId&&av.repositoryKind==="assistant"&&av.version===cv.version&&av.sourceCommit===cv.sourceCommit,"System versions diverge; reconcile before publication");
 const catalog=validateModuleCatalog(get("core/config/workspace-modules.json")),ac=read("core/config/workspace-modules.json");check(JSON.stringify(ac)===JSON.stringify(catalog),"Module catalog skew");
 const manifest=validateAssistantManifest(read("core/references/repository-manifest.json"));const index=manifest.schemaVersion===2?null:validateSkillIndex(read("core/references/skill-index.json"),catalog);
 const runtime=runtimeSettings(get("custom/runtime-settings.json"),catalog),current=read("custom/assistant-policy.json");
 check(current.schemaVersion===1&&current.organizationId===orgId&&current.repositoryId===String(r.id),"Publication identity mismatch");
 const next=assistantPolicy({...current,enabled:true,enabledModules:runtime.modules},catalog,index);
 const tree=n.treeMap(r.full_name,ah.tree.sha);
 if(index===null)check(![...tree.keys()].some(p=>p==="core/plugin.json"||p.startsWith("core/bootstrap-plugin/")||p.startsWith("core/skills/")||p==="core/references/skill-index.json"),"Unexpected client assets in policy repository");
 else for(const skill of new Set(Object.values(index.modules).flat()))check(tree.has("core/skills/"+skill+"/SKILL.md"),"Missing managed skill "+skill);
 for(const p of Object.values(next.customSkills))check(tree.has(p),"Missing approved customization "+p);
 return {actorId,target,config,parent,assistant:r,head:ah,catalog,index,current,next,runtime};
}
export function publishPolicy(state,next){
 next=assistantPolicy(next,state.catalog,state.index);
 const tree=n.treeMap(state.assistant.full_name,state.head.tree.sha);
 for(const p of Object.values(next.customSkills))check(tree.has(p),"Missing approved customization "+p);
 n.verifyOwner(state.config.owner.login,String(state.config.owner.id),state.actorId);n.ownerOnlyRepository(state.target,state.actorId);n.assistantReadOnlyAudience(state.assistant.full_name,state.actorId);
 check(n.branchCommit(state.target,state.config).sha===state.parent.sha&&n.branchCommit(state.assistant.full_name,state.assistant).sha===state.head.sha,"Publication source changed");
 const content=pretty(next);if(JSON.stringify(next)===JSON.stringify(state.current))return state.head.sha;
 const c=n.commitFiles(state.assistant.full_name,state.assistant,state.head,new Map([["custom/assistant-policy.json",content]]),"Publish organization Assistant policy");
 check(JSON.stringify(n.readBoundJson(state.assistant.full_name,"custom/assistant-policy.json",c))===JSON.stringify(next),"Assistant policy readback failed");return c;
}
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use authenticated owner CLI");
 const [org,orgId,configId,...args]=process.argv.slice(2);
 const apply=args.at(-1)==="--apply";if(apply)args.pop();
 check(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(org??"")&&[orgId,configId].every(x=>/^[1-9][0-9]*$/.test(x??""))&&(!args.length||args.length===1&&["--review-first","--follow-approved","--pause"].includes(args[0])||args.length===2&&["--custom-skill","--remove-custom-skill"].includes(args[0])&&/^[a-z][a-z0-9-]{1,62}$/.test(args[1])),"Usage: node core/tools/run-workspace-assistant-publish.mjs ORGANIZATION ORG_ID CONFIG_ID [--review-first|--follow-approved|--pause|--custom-skill ID|--remove-custom-skill ID] [--apply]");
 const state=inspectPublication(org,orgId,configId),candidate={...state.next,customSkills:{...state.next.customSkills}};
 if(args[0]==="--pause")candidate.enabled=false;
 if(args[0]==="--review-first")candidate.updatePreference="review-first";
 if(args[0]==="--follow-approved")candidate.updatePreference="follow-approved";
 if(args[0]==="--custom-skill")candidate.customSkills[args[1]]="custom/skills/"+args[1]+"/SKILL.md";
 if(args[0]==="--remove-custom-skill")delete candidate.customSkills[args[1]];
 const next=assistantPolicy(candidate,state.catalog,state.index);const tree=n.treeMap(state.assistant.full_name,state.head.tree.sha);for(const p of Object.values(next.customSkills))check(tree.has(p),"Missing approved customization "+p);
 console.log(pretty(next));if(!apply)return;
 check(stdin.isTTY,"Interactive owner confirmation required");const r=createInterface({input:stdin,output:stdout});try{check((await r.question("Type PUBLISH "+org+"/"+orgId+": ")).trim()==="PUBLISH "+org+"/"+orgId,"Confirmation mismatch")}finally{r.close()}
 console.log("ASSISTANT POLICY VERIFIED "+publishPolicy(state,next));
}
import {pathToFileURL} from "node:url";
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error("STOPPED: "+e.message);process.exitCode=1});
