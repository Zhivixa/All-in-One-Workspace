// Verify the native operating contract in the protected configuration repository.
import {runtimeSettings} from "./workspace-runtime-settings.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},numeric=x=>typeof x==="string"&&/^[1-9][0-9]*$/.test(x),sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
export const policyPaths=Object.freeze({catalog:"core/config/workspace-modules.json",contract:"core/references/operating-contract.md",runtime:"custom/runtime-settings.json",receipt:"installed-version.json"});
export function validatePolicyManifest(m){
 check(m?.schemaVersion===3&&m.policyProtocol===3&&Object.keys(policyPaths).every(k=>m.paths?.[k]===policyPaths[k])&&Object.keys(m.paths).length===Object.keys(policyPaths).length,"Unsupported organization policy protocol");return m;
}
export function resolvePolicySnapshot({repo,expected,commit,receipt,manifest,catalog,runtime,treePaths}){
 check(expected&&numeric(expected.organizationId)&&numeric(expected.repositoryId)&&typeof expected.organization==="string"&&repo?.name==="aio-workspace-config"&&repo.full_name?.toLowerCase()===expected.organization.toLowerCase()+"/aio-workspace-config"&&String(repo.id)===expected.repositoryId&&String(repo.owner?.id)===expected.organizationId&&repo.private===true&&!repo.archived&&!repo.fork&&repo.permissions?.admin===true,"Configuration repository identity/access mismatch");
 check(sha(commit)&&receipt?.schemaVersion===2&&receipt.layout==="single-config"&&receipt.repositoryKind==="config"&&receipt.repositoryId===expected.repositoryId&&receipt.organizationId===expected.organizationId&&/^\d+\.\d+\.\d+$/.test(receipt.version??"")&&sha(receipt.sourceCommit),"Invalid configuration version receipt");
 validatePolicyManifest(manifest);check(treePaths instanceof Set,"Complete immutable tree required");
 for(const path of ["core/references/repository-manifest.json",...Object.values(policyPaths)])check(treePaths.has(path),"Missing policy asset "+path);
 const settings=runtimeSettings(runtime,catalog);
 return {version:receipt.version,sourceCommit:receipt.sourceCommit,commit,settings,enabledModules:[...catalog.core.map(x=>x.id),...settings.modules]};
}
