// Explicit local owner pilot, not a production-certification or automation bypass.
const check=(v,m)=>{if(!v)throw Error(m)},numeric=x=>typeof x==="string"&&/^[1-9][0-9]*$/.test(x),sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
export function parseOwnerProvisioningArgs(argv){
 const args=[...argv],apply=args.at(-1)==="--apply";if(apply)args.pop();
 const ownerPilot=args.at(-1)==="--owner-pilot";if(ownerPilot)args.pop();
 check(args.length===4,"Usage: node core/tools/run-workspace-provisioning.mjs ORGANIZATION ORG_ID CONFIG_REPO_ID REQUEST.json [--owner-pilot] [--apply]");
 const [organization,organizationId,configId,requestPath]=args;
 check(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(organization??"")&&organization.toLowerCase()!=="zhivixa"&&numeric(organizationId)&&organizationId!=="362847975"&&numeric(configId),"Exact non-publisher organization identity required");
 const sandbox=/-sandbox$/i.test(organization);
 check(!ownerPilot||!sandbox,"Owner pilot is only for an explicitly selected non-Sandbox organization");
 check(!apply||sandbox||ownerPilot,"Non-Sandbox writes require explicit --owner-pilot; no production automation is enabled");
 if(ownerPilot)check(!/^(pr:|requests\/)/.test(requestPath),"Owner pilot accepts a reviewed local request file only");
 return {organization,organizationId,configId,requestPath,apply,ownerPilot,sandbox};
}
export function verifyInstallationBinding({organization,organizationId,configId,config,assistant,registry,installed,av}){
 check(registry?.schemaVersion===2&&registry.organization===organization&&registry.organizationId===organizationId&&registry.systemRepositories?.config?.id===configId&&registry.systemRepositories.config.nodeId===config.node_id&&registry.systemRepositories?.assistant?.id===String(assistant.id)&&registry.systemRepositories.assistant.nodeId===assistant.node_id,"Installation registry identity mismatch");
 check(config.name==="aio-workspace-config"&&assistant.name==="aio-workspace-ai-assistant"&&String(config.id)===configId&&String(config.owner?.id)===organizationId&&String(assistant.owner?.id)===organizationId&&config.private===true&&assistant.private===true&&!config.archived&&!assistant.archived&&!config.fork&&!assistant.fork,"System repository scope mismatch");
 check(installed?.schemaVersion===2&&av?.schemaVersion===2&&installed.repositoryKind==="config"&&av.repositoryKind==="assistant"&&installed.organizationId===organizationId&&av.organizationId===organizationId&&installed.repositoryId===configId&&av.repositoryId===String(assistant.id)&&typeof installed.version==="string"&&/^\d+\.\d+\.\d+$/.test(installed.version)&&sha(installed.sourceCommit)&&av.version===installed.version&&av.sourceCommit===installed.sourceCommit,"System version/receipt mismatch");
 return true;
}
export function verifyPilotIsolation(configVars,assistantVars,paths){
 check(configVars&&assistantVars&&paths instanceof Set,"Complete pilot preflight required");
 for(const v of [configVars,assistantVars])for(const name of ["AIO_PROVISIONING_ENABLED","AIO_WORKSPACE_SYNC_ENABLED","AIO_AUTOMATIC_UPDATES_ENABLED","AIO_ACCESS_ENABLED"])check(v[name]===undefined||v[name]==="false","Privileged automation or automatic updates are enabled: "+name);
 check(!paths.has("registry/gateway-policy.json")&&!paths.has("registry/sync-policy.json"),"Existing or partial App activation; reconcile before owner pilot");
 return true;
}
export const ownerPilotLock="aio-owner-provisioning-lock";

export function verifiedVariablePages(pages){
 check(Array.isArray(pages)&&pages.length>0&&pages.every(p=>Number.isInteger(p.total_count)&&p.total_count>=0&&Array.isArray(p.variables)&&p.total_count===pages[0].total_count),"Incomplete repository variable inventory");
 const rows=pages.flatMap(p=>p.variables);
 check(rows.length===pages[0].total_count&&new Set(rows.map(x=>x.name)).size===rows.length&&rows.every(x=>typeof x.name==="string"&&typeof x.value==="string"),"Incomplete or duplicate repository variables");
 return Object.fromEntries(rows.map(v=>[v.name,v.value]));
}

// The GitHub GET and DELETE reference endpoints differ (ref versus refs).
// Verify exact lock identity before deletion and absence afterwards.
export function releaseOwnerOperationLock(api,target,expectedSha){
 check(/^[a-z0-9-]+\/aio-workspace-config$/i.test(target)&&sha(expectedSha),"Invalid lock scope");
 const ref="refs/tags/"+ownerPilotLock,root="repos/"+target+"/git/";
 const lock=api(root+"ref/tags/"+ownerPilotLock);
 check(lock.ref===ref&&lock.object?.sha===expectedSha,"Operation lock identity changed; preserve lock");
 api(root+"refs/tags/"+ownerPilotLock,"DELETE");
 const remaining=api(root+"matching-refs/tags/"+ownerPilotLock);
 check(Array.isArray(remaining)&&!remaining.some(x=>x.ref===ref),"Lock release readback failed");
 return true;
}
