#!/usr/bin/env node
// Owner-operated one-time setup. Existing sync App, secrets, and permissions remain untouched.
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
import * as n from "./workspace-native.mjs";
import {createProvisioningBroker} from "./workspace-gateway-broker.mjs";
import {gatewayEnvironment,verifyProtectedEnvironment,provisioningPermissions} from "./workspace-gateway-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},pretty=x=>JSON.stringify(x,null,2)+"\n";
async function ask(prompt){const rl=createInterface({input:stdin,output:stdout});try{return (await rl.question(prompt)).trim()}finally{rl.close()}}
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use authenticated owner CLI without token/debug overrides");
 const [org,orgId,configId,...rest]=process.argv.slice(2);
 check(/^[a-z0-9][a-z0-9-]*-sandbox$/i.test(org??"")&&[orgId,configId].every(x=>/^[1-9][0-9]*$/.test(x??""))&&rest.length<=1&&(!rest.length||rest[0]==="--apply"),"Usage: node core/tools/run-workspace-gateway-activation.mjs SANDBOX ORG_ID CONFIG_ID [--apply]");
 const {actor}=n.verifyOwner(org,orgId),actorId=String(actor.id),target=org+"/aio-workspace-config",boot=n.api("repos/"+target);
 n.verifyPrivateRepo(boot,{organization:org,organizationId:orgId},"aio-workspace-config",{id:configId});n.ownerOnlyRepository(target,actorId);
 const parent=n.branchCommit(target,boot),registry=n.readBoundJson(target,"registry/resources.json",parent.sha),requestPolicy=n.readBoundJson(target,"registry/request-policy.json",parent.sha),tree=n.treeMap(target,parent.tree.sha);
 check(registry.schemaVersion===2&&registry.organization===org&&registry.organizationId===orgId&&registry.systemRepositories.config.id===configId&&registry.systemRepositories.config.nodeId===boot.node_id&&requestPolicy.submitterIds?.length===1&&requestPolicy.submitterIds[0]===actorId,"Installation or owner request policy mismatch");
 check(tree.has(".github/workflows/aio-workspace-provisioning.yml"),"Gateway workflow not installed");
 const vars=()=>Object.fromEntries(JSON.parse(n.gh(["variable","list","--repo",target,"--json","name,value"])).map(v=>[v.name,v.value]));
 const current=vars();
 check(current.AIO_PROVISIONING_ENABLED!=="true"&&!current.AIO_PROVISIONING_CLIENT_ID&&!tree.has("registry/gateway-policy.json"),"Existing or partial gateway setup; reconcile instead of overwriting");
 const envs=n.api("repos/"+target+"/environments?per_page=100");
 check(Array.isArray(envs.environments)&&envs.total_count===envs.environments.length,"Incomplete environment inventory");
 const existing=envs.environments.find(x=>x.name===gatewayEnvironment);
 if(existing){
  const b=n.api("repos/"+target+"/environments/"+gatewayEnvironment+"/deployment-branch-policies?per_page=100");
  check(b.total_count===1,"Existing gateway environment is not safely scoped");verifyProtectedEnvironment(existing,b.branch_policies,boot.default_branch);
  const keys=n.api("repos/"+target+"/environments/"+gatewayEnvironment+"/secrets?per_page=100");
  check(keys.total_count===0,"Existing environment secrets; do not adopt");
 }
 console.log(pretty({organization:org,organizationId:orgId,configurationRepository:configId,environment:gatewayEnvironment,allowedBranch:boot.default_branch,permissions:provisioningPermissions,installation:"all",existingEnvironment:Boolean(existing)}));
 console.log("Create a separate PRIVATE organization-owned App in GitHub settings. Do not modify the synchronization App. Repository creation: write, Administration: read; never Administration write. Disable webhooks. Install on All repositories.");
 console.log("The environment must support private-repository custom branch policies; this script does not purchase a plan or relax protections.");
 if(!rest.length)return;
 check(stdin.isTTY&&await ask("Type ENABLE "+org+"/"+orgId+" to configure the separate gateway: ")==="ENABLE "+org+"/"+orgId,"Confirmation mismatch");
 const appId=await ask("Provisioning App numeric App ID: "),clientId=await ask("Provisioning App Client ID: "),pem=readFileSync((await ask("Local provisioning App private-key PEM path: ")).replace(/^"(.*)"$/,"$1"),"utf8");
 check(/^[1-9][0-9]*$/.test(appId),"Invalid App ID");
 const broker=await createProvisioningBroker({clientId,pem,organizationId:orgId,appId});
 try{const token=await broker.mint({contents:"read",administration:"read",members:"read",pull_requests:"read",organization_projects:"write"},[registry.systemRepositories.config,registry.systemRepositories.assistant]);await broker.revoke(token)}finally{await broker.close()}
 const guard=()=>{n.verifyOwner(org,orgId,actorId);n.ownerOnlyRepository(target,actorId);check(n.branchCommit(target,boot).sha===parent.sha,"Configuration changed")};
 guard();
 if(!existing){
  n.api("repos/"+target+"/environments/"+gatewayEnvironment,"PUT",{deployment_branch_policy:{protected_branches:false,custom_branch_policies:true}});
  n.api("repos/"+target+"/environments/"+gatewayEnvironment+"/deployment-branch-policies","POST",{name:boot.default_branch,type:"branch"});
 }
 const env=n.api("repos/"+target+"/environments/"+gatewayEnvironment),branches=n.api("repos/"+target+"/environments/"+gatewayEnvironment+"/deployment-branch-policies?per_page=100");
 check(branches.total_count===1,"Environment scope not verified");verifyProtectedEnvironment(env,branches.branch_policies,boot.default_branch);
 guard();
 const set=(name,value)=>n.gh(["variable","set",name,"--repo",target,"--body",value]);
 set("AIO_PROVISIONING_ENABLED","false");
 const secret=spawnSync("gh",["secret","set","AIO_PROVISIONING_PRIVATE_KEY","--repo",target,"--env",gatewayEnvironment],{input:pem,encoding:"utf8",timeout:60000,windowsHide:true});
 check(!secret.error&&secret.status===0,"Environment key storage failed; inspect setup before retry");
 const keys=n.api("repos/"+target+"/environments/"+gatewayEnvironment+"/secrets?per_page=100");
 check(keys.total_count===1&&keys.secrets?.[0]?.name==="AIO_PROVISIONING_PRIVATE_KEY","Environment secret readback failed");
 set("AIO_PROVISIONING_CLIENT_ID",clientId);
 guard();const policy={schemaVersion:1,enabled:true,organizationId:orgId,configRepositoryId:configId,ownerIds:[actorId],appId,environment:gatewayEnvironment};
 const commit=n.commitFiles(target,boot,parent,new Map([["registry/gateway-policy.json",pretty(policy)]]),"Activate isolated AIO provisioning gateway");
 check(JSON.stringify(n.readBoundJson(target,"registry/gateway-policy.json",commit))===JSON.stringify(policy),"Gateway policy readback failed");
 set("AIO_PROVISIONING_ENABLED","true");check(vars().AIO_PROVISIONING_ENABLED==="true","Activation variable readback failed");
 console.log("GATEWAY ACTIVATION VERIFIED; owner-approved App and default-branch environment. Live provisioning acceptance remains separate.");
}
main().catch(e=>{console.error("STOPPED: "+e.message+"; preserve App and setup receipts, do not blindly repeat");process.exitCode=1});
