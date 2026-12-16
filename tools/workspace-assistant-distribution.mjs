// Pure validation for organization-approved, repository-driven Assistant content.
import {validateModuleCatalog,moduleSelection} from "./workspace-runtime-settings.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},id=x=>typeof x==="string"&&/^[a-z][a-z0-9-]{1,62}$/.test(x),numeric=x=>typeof x==="string"&&/^[1-9][0-9]*$/.test(x),sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x),version=x=>typeof x==="string"&&/^\d+\.\d+\.\d+$/.test(x);
const plain=x=>x&&typeof x==="object"&&!Array.isArray(x);
export const loaderProtocol=1;
export const manifestPaths=Object.freeze({catalog:"core/config/workspace-modules.json",index:"core/references/skill-index.json",contract:"core/references/operating-contract.md",policy:"custom/assistant-policy.json",receipt:"installed-version.json"});
export const policyPaths=Object.freeze({catalog:"core/config/workspace-modules.json",contract:"core/references/operating-contract.md",policy:"custom/assistant-policy.json",receipt:"installed-version.json"});
export function validateAssistantManifest(m){
 if(m?.schemaVersion===2){check(m.policyProtocol===2&&Object.keys(policyPaths).every(k=>m.paths?.[k]===policyPaths[k])&&Object.keys(m.paths).length===Object.keys(policyPaths).length,"Unsupported organization policy protocol");return m;}
 check(m?.schemaVersion===1&&m.loaderProtocol===loaderProtocol&&Object.keys(manifestPaths).every(k=>m.paths?.[k]===manifestPaths[k])&&Object.keys(m.paths).length===Object.keys(manifestPaths).length,"Unsupported Assistant manifest/loader protocol");
 return m;
}
export function validateSkillIndex(index,catalog){
 validateModuleCatalog(catalog);
 const ids=[...catalog.core,...catalog.optional].map(x=>x.id);
 check(index?.schemaVersion===1&&plain(index.modules)&&Object.keys(index.modules).length===ids.length&&ids.every(x=>Object.hasOwn(index.modules,x)),"Module index mismatch");
 for(const [m,skills] of Object.entries(index.modules))check(Array.isArray(skills)&&skills.length>0&&skills.length<=100&&skills.every(id)&&new Set(skills).size===skills.length&&skills.includes(m),"Invalid skill index");
 check(Array.isArray(index.compatibilityRouters)&&index.compatibilityRouters.every(id),"Invalid compatibility routers");
 return index;
}
export function assistantPolicy({organizationId,repositoryId,enabledModules=[],enabled=true,updatePreference="follow-approved",customSkills={}},catalog,index){
 if(index===null){validateModuleCatalog(catalog);check(plain(customSkills)&&Object.keys(customSkills).length===0,"Protocol 2 does not distribute custom skills");}else validateSkillIndex(index,catalog);
 check(numeric(organizationId)&&numeric(repositoryId)&&typeof enabled==="boolean"&&["follow-approved","review-first"].includes(updatePreference)&&plain(customSkills),"Invalid local Assistant policy");
 const chosen=moduleSelection(enabledModules,catalog),known=new Set(index===null?[]:Object.values(index.modules).flat()),overrides={};
 for(const [skill,path] of Object.entries(customSkills)){
  check(id(skill)&&known.has(skill)&&path==="custom/skills/"+skill+"/SKILL.md","Invalid custom skill path or unregistered skill");
  overrides[skill]=path;
 }
 return {schemaVersion:1,organizationId,repositoryId,enabled,enabledModules:chosen,updatePreference,customSkills:overrides};
}
export function resolveAssistantRelease({repo,expected,commit,receipt,manifest,catalog,index,policy,treePaths}){
 check(expected&&numeric(expected.organizationId)&&numeric(expected.repositoryId)&&typeof expected.organization==="string"&&repo?.name==="aio-workspace-ai-assistant"&&typeof repo.full_name==="string"&&repo.full_name.toLowerCase()===expected.organization.toLowerCase()+"/aio-workspace-ai-assistant"&&String(repo.id)===expected.repositoryId&&String(repo.owner?.id)===expected.organizationId&&repo.private===true&&!repo.archived&&!repo.fork&&repo.permissions?.pull===true,"Assistant repository identity/read access mismatch");
 check(sha(commit)&&receipt?.schemaVersion===2&&receipt.repositoryKind==="assistant"&&receipt.repositoryId===expected.repositoryId&&receipt.organizationId===expected.organizationId&&version(receipt.version)&&sha(receipt.sourceCommit),"Invalid installed Assistant release receipt");
 validateAssistantManifest(manifest);const nativePolicy=manifest.schemaVersion===2;
 if(nativePolicy){check(index===null,"Policy protocol 2 does not accept a skill index");validateModuleCatalog(catalog);}else validateSkillIndex(index,catalog);
 check(policy?.schemaVersion===1&&policy.organizationId===expected.organizationId&&policy.repositoryId===expected.repositoryId,"Local policy identity mismatch");
 const local=assistantPolicy(policy,catalog,index);check(local.enabled,"Assistant publication paused by administrator");
 check(treePaths instanceof Set,"Complete immutable file inventory required");
 for(const path of ["core/references/repository-manifest.json",...Object.values(nativePolicy?policyPaths:manifestPaths)])check(treePaths.has(path),"Missing manifest asset "+path);
 if(nativePolicy)check(![...treePaths].some(p=>p==="core/plugin.json"||p.startsWith("core/bootstrap-plugin/")||p.startsWith("core/skills/")||p==="core/references/skill-index.json"),"Unexpected client assets in policy repository");
 else for(const skill of new Set([...Object.values(index.modules).flat(),...index.compatibilityRouters]))check(treePaths.has("core/skills/"+skill+"/SKILL.md"),"Missing managed skill "+skill);
 for(const path of Object.values(local.customSkills))check(treePaths.has(path),"Missing approved customization "+path);
 return {version:receipt.version,sourceCommit:receipt.sourceCommit,commit,enabledModules:[...catalog.core.map(x=>x.id),...local.enabledModules],local,index};
}
export function selectAssistantSkill(release,module,skill){
 check(release.index!==null,"Skill selection belongs to the external client");
 check(id(module)&&id(skill)&&release.enabledModules.includes(module)&&release.index.modules[module]?.includes(skill),"Disabled module or unregistered skill");
 return {managed:"core/skills/"+skill+"/SKILL.md",custom:release.local.customSkills[skill]??null,commit:release.commit};
}
