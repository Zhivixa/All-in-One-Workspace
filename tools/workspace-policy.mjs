// Validate a published organization policy against an immutable native repository identity.
import {validateModuleCatalog,moduleSelection} from "./workspace-runtime-settings.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},numeric=x=>typeof x==="string"&&/^[1-9][0-9]*$/.test(x),sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x),version=x=>typeof x==="string"&&/^\d+\.\d+\.\d+$/.test(x);
export const policyPaths=Object.freeze({catalog:"core/config/workspace-modules.json",contract:"core/references/operating-contract.md",policy:"custom/organization-policy.json",receipt:"installed-version.json"});
export function validatePolicyManifest(m){
 check(m?.schemaVersion===2&&m.policyProtocol===2&&Object.keys(policyPaths).every(k=>m.paths?.[k]===policyPaths[k])&&Object.keys(m.paths).length===Object.keys(policyPaths).length,"Unsupported organization policy protocol");return m;
}
export function organizationPolicy(p,catalog){
 validateModuleCatalog(catalog);
 check(p?.schemaVersion===2&&numeric(p.organizationId)&&numeric(p.repositoryId)&&typeof p.enabled==="boolean"&&Array.isArray(p.enabledModules)&&Object.keys(p).length===5,"Invalid organization policy");
 return {schemaVersion:2,organizationId:p.organizationId,repositoryId:p.repositoryId,enabled:p.enabled,enabledModules:moduleSelection(p.enabledModules,catalog)};
}
export function resolvePolicySnapshot({repo,expected,commit,receipt,manifest,catalog,policy,treePaths,allowPaused=false}){
 check(expected&&numeric(expected.organizationId)&&numeric(expected.repositoryId)&&typeof expected.organization==="string"&&repo?.name==="aio-workspace-policy"&&repo.full_name?.toLowerCase()===expected.organization.toLowerCase()+"/aio-workspace-policy"&&String(repo.id)===expected.repositoryId&&String(repo.owner?.id)===expected.organizationId&&repo.private===true&&!repo.archived&&!repo.fork&&repo.permissions?.pull===true,"Policy repository identity/read access mismatch");
 check(sha(commit)&&receipt?.schemaVersion===2&&receipt.repositoryKind==="policy"&&receipt.repositoryId===expected.repositoryId&&receipt.organizationId===expected.organizationId&&version(receipt.version)&&sha(receipt.sourceCommit),"Invalid policy version receipt");
 validatePolicyManifest(manifest);
 const local=organizationPolicy(policy,catalog);
 check(local.organizationId===expected.organizationId&&local.repositoryId===expected.repositoryId,"Policy identity mismatch");
 check(local.enabled||allowPaused,"Policy publication paused");
 check(treePaths instanceof Set,"Complete immutable file inventory required");
 for(const path of ["core/references/repository-manifest.json",...Object.values(policyPaths)])check(treePaths.has(path),"Missing policy asset "+path);
 return {version:receipt.version,sourceCommit:receipt.sourceCommit,commit,enabledModules:local.enabled?[...catalog.core.map(x=>x.id),...local.enabledModules]:[],local};
}
