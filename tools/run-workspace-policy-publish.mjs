#!/usr/bin/env node
// Owner-controlled user-visible projection. No privilege grants or secret copies.
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import * as n from "./workspace-native.mjs";
import {runtimeSettings,validateModuleCatalog} from "./workspace-runtime-settings.mjs";
import {organizationPolicy,resolvePolicySnapshot} from "./workspace-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},pretty=x=>JSON.stringify(x,null,2)+"\n";
export function inspectPublication(org,orgId,configId,expectedActor){
 const {actor}=n.verifyOwner(org,orgId,expectedActor),actorId=String(actor.id),target=org+"/aio-workspace-config",config=n.api("repos/"+target);
 n.verifyPrivateRepo(config,{organization:org,organizationId:orgId},"aio-workspace-config",{id:configId});n.ownerOnlyRepository(target,actorId);
 const parent=n.branchCommit(target,config),get=p=>n.readBoundJson(target,p,parent.sha),registry=get("registry/resources.json"),cv=get("installed-version.json");
 check(registry.schemaVersion===2&&registry.organization===org&&registry.organizationId===orgId&&registry.systemRepositories.config.id===configId&&registry.systemRepositories.config.nodeId===config.node_id&&cv.repositoryId===configId&&cv.organizationId===orgId&&cv.repositoryKind==="config","Config identity mismatch");
 const b=registry.systemRepositories.policy,r=n.api("repos/"+org+"/aio-workspace-policy");n.verifyPrivateRepo(r,{organization:org,organizationId:orgId},"aio-workspace-policy",b);check(r.node_id===b.nodeId,"Policy identity drift");
 n.policyReadOnlyAudience(r.full_name,actorId);
 const ah=n.branchCommit(r.full_name,r),read=p=>n.readBoundJson(r.full_name,p,ah.sha),av=read("installed-version.json");
 check(av.repositoryId===String(r.id)&&av.organizationId===orgId&&av.repositoryKind==="policy"&&av.version===cv.version&&av.sourceCommit===cv.sourceCommit,"System versions diverge; reconcile before publication");
 const catalog=validateModuleCatalog(get("core/config/workspace-modules.json")),ac=read("core/config/workspace-modules.json");check(JSON.stringify(ac)===JSON.stringify(catalog),"Module catalog skew");
 const manifest=read("core/references/repository-manifest.json");
 const runtime=runtimeSettings(get("custom/runtime-settings.json"),catalog),current=read("custom/organization-policy.json");
 check(current.schemaVersion===2&&current.organizationId===orgId&&current.repositoryId===String(r.id),"Publication identity mismatch");
 const tree=n.treeMap(r.full_name,ah.tree.sha);
 resolvePolicySnapshot({repo:r,expected:{organization:org,organizationId:orgId,repositoryId:String(r.id)},commit:ah.sha,receipt:av,manifest,catalog,policy:current,treePaths:new Set(tree.keys()),allowPaused:true});
 const next=organizationPolicy({...current,enabled:true,enabledModules:runtime.modules},catalog);
 return {actorId,target,config,parent,policy:r,head:ah,catalog,current,next,runtime};
}
export function publishPolicy(state,next){
 next=organizationPolicy(next,state.catalog);
 n.verifyOwner(state.config.owner.login,String(state.config.owner.id),state.actorId);n.ownerOnlyRepository(state.target,state.actorId);n.policyReadOnlyAudience(state.policy.full_name,state.actorId);
 check(n.branchCommit(state.target,state.config).sha===state.parent.sha&&n.branchCommit(state.policy.full_name,state.policy).sha===state.head.sha,"Publication source changed");
 const content=pretty(next);if(JSON.stringify(next)===JSON.stringify(state.current))return state.head.sha;
 const c=n.commitFiles(state.policy.full_name,state.policy,state.head,new Map([["custom/organization-policy.json",content]]),"Publish organization Policy policy");
 check(JSON.stringify(n.readBoundJson(state.policy.full_name,"custom/organization-policy.json",c))===JSON.stringify(next),"Policy policy readback failed");return c;
}
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use authenticated owner CLI");
 const [org,orgId,configId,...args]=process.argv.slice(2);
 const apply=args.at(-1)==="--apply";if(apply)args.pop();
 check(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(org??"")&&[orgId,configId].every(x=>/^[1-9][0-9]*$/.test(x??""))&&(!args.length||args.length===1&&["--pause","--resume"].includes(args[0])),"Usage: node core/tools/run-workspace-policy-publish.mjs ORGANIZATION ORG_ID CONFIG_ID [--pause|--resume] [--apply]");
 const state=inspectPublication(org,orgId,configId),candidate={...state.next};
 if(args[0]==="--pause")candidate.enabled=false;
 const next=organizationPolicy(candidate,state.catalog);
 console.log(pretty(next));if(!apply)return;
 check(stdin.isTTY,"Interactive owner confirmation required");const r=createInterface({input:stdin,output:stdout});try{check((await r.question("Type PUBLISH "+org+"/"+orgId+": ")).trim()==="PUBLISH "+org+"/"+orgId,"Confirmation mismatch")}finally{r.close()}
 console.log("POLICY POLICY VERIFIED "+publishPolicy(state,next));
}
import {pathToFileURL} from "node:url";
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error("STOPPED: "+e.message);process.exitCode=1});
