// Update decision only; does not download/execute code or modify repositories.
const semver=x=>typeof x==="string"&&/^\d+\.\d+\.\d+$/.test(x);
const cmp=(a,b)=>{const x=a.split(".").map(Number),y=b.split(".").map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return Math.sign(x[i]-y[i]);return 0};
export function planSystemUpdate(installed,candidate,policy){
 if(!candidate||candidate.schemaVersion!==2||candidate.releaseApproved!==true||candidate.channel!==policy.channel||!semver(candidate.version)||!/^[a-f0-9]{40}$/.test(candidate.sourceCommit??""))return {decision:"NO_APPROVED_RELEASE",canApply:false};
 if(!semver(installed.version)||!["automatic-compatible","approval-required","manual"].includes(policy.mode))return {decision:"INVALID_LOCAL_POLICY",canApply:false};
 if(cmp(candidate.version,installed.version)<=0)return {decision:"UP_TO_DATE",canApply:false};
 if(installed.layout!=="single-config"||Object.keys(candidate.assets??{}).length!==1||!Array.isArray(candidate.assets.config))return {decision:"APPROVAL_REQUIRED",canApply:false,reason:"Reviewed layout migration required"};
 const compatible=semver(candidate.minimumInstalledVersion)&&cmp(installed.version,candidate.minimumInstalledVersion)>=0&&candidate.version.split(".")[0]===installed.version.split(".")[0]&&candidate.schemaMigration!==true;
 // Changes outside native managed assets always require review.
 const unsupportedAsset=Object.values(candidate.assets??{}).some(list=>Array.isArray(list)&&list.some(f=>typeof f?.path!=="string"||!(/^(core\/(config|tools|starter|docs)\/|core\/references\/(repository-manifest\.json|operating-contract\.md)$)/.test(f.path))));
 if(unsupportedAsset)return {decision:"APPROVAL_REQUIRED",canApply:false,reason:"Outside native managed asset scope"};
 const governanceChange=Object.values(candidate.assets??{}).some(list=>Array.isArray(list)&&list.some(f=>f?.path==="core/config/workspace-modules.json"||f?.path==="core/references/repository-manifest.json"));
 const allowed=compatible&&!governanceChange&&policy.automaticClasses.includes(candidate.changeClass);
 return {decision:policy.mode==="manual"?"MANUAL_UPDATE":policy.mode==="automatic-compatible"&&allowed?"AUTOMATIC_CANDIDATE":"APPROVAL_REQUIRED",version:candidate.version,sourceCommit:candidate.sourceCommit,managedRoot:policy.managedRoot,preserveRoots:policy.preserveRoots,canApply:false,reason:"Release integrity, protected-path diff, compatibility and rollback validation required before any write"};
}
