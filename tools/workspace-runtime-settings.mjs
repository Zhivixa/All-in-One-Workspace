// Organization-local settings, no secrets or remote shell endpoints.
const check=(v,m)=>{if(!v)throw Error(m)};
// The versioned JSON catalog is the only module definition source.
const moduleId=x=>typeof x==="string"&&/^[a-z][a-z0-9-]{1,62}$/.test(x);
export function validateModuleCatalog(catalog){
 check(catalog?.schemaVersion===1&&Array.isArray(catalog.core)&&catalog.core.length>0&&Array.isArray(catalog.optional)&&catalog.core.length+catalog.optional.length<=100,"Invalid module catalog");
 const ids=new Set(),seen=new Set();
 const stableCore=["business-management","product-management","project-management","documentation-management","system-administration"];
 check(catalog.core.length===stableCore.length&&stableCore.every(id=>catalog.core.some(m=>m.id===id)),"Protocol 1 core set is immutable; new modules must be optional");
 for(const m of catalog.core){check(moduleId(m.id)&&typeof m.name==="string"&&m.name.length>0&&m.name.length<=100&&!ids.has(m.id),"Invalid/duplicate core module");ids.add(m.id);seen.add(m.id)}
 for(const m of catalog.optional){check(moduleId(m.id)&&typeof m.name==="string"&&m.name.length>0&&m.name.length<=100&&!ids.has(m.id)&&Array.isArray(m.requires)&&new Set(m.requires).size===m.requires.length&&m.requires.every(x=>seen.has(x)),"Invalid module/dependency order");ids.add(m.id);seen.add(m.id)}
 check(Array.isArray(catalog.defaultOptional)&&catalog.defaultOptional.length===0,"New optional modules must default disabled");
 return catalog;
}
export function moduleSelection(ids=[],catalog){
 catalog=validateModuleCatalog(catalog);
 check(Array.isArray(ids)&&ids.every(moduleId)&&new Set(ids).size===ids.length,"Invalid or duplicate module selection");
 const known=new Set(catalog.optional.map(x=>x.id));check(ids.every(x=>known.has(x)),"Unknown or nonoptional module");
 const selected=new Set([...catalog.core.map(x=>x.id),...ids]);
 for(const m of catalog.optional)if(selected.has(m.id))check(m.requires.every(x=>selected.has(x)),"Missing dependency for "+m.id);
 return catalog.optional.filter(x=>selected.has(x.id)).map(x=>x.id);
}
export function moduleEnabled(settings,id,catalog){
 catalog=validateModuleCatalog(catalog);
 check([...catalog.core,...catalog.optional].some(x=>x.id===id),"Unknown module");
 const selected=moduleSelection(settings.modules,catalog);
 return catalog.core.some(x=>x.id===id)||selected.includes(id);
}
export async function askModules(ask,current=[],catalog){
 catalog=validateModuleCatalog(catalog);
 const previous=new Set(moduleSelection(current,catalog)),selected=[],core=new Set(catalog.core.map(x=>x.id));
 for(const m of catalog.optional){
  if(!m.requires.every(x=>core.has(x)||selected.includes(x)))continue;
  const answer=(await ask("Enable "+m.name+" management module?\n  Y = Enable this management module; N = Leave it disabled. No permissions or repositories are created.\n  Press Enter for "+(previous.has(m.id)?"Yes (default)":"No (default)")+".\n  Your choice: ")).toLowerCase();
  check(["","y","yes","n","no"].includes(answer),"Choose yes or no");
  if(answer?["y","yes"].includes(answer):previous.has(m.id))selected.push(m.id);
 }
 return moduleSelection(selected,catalog);
}
export const hosted=["ubuntu-latest"];
export function runnerSettings(mode="hosted",label="",host=""){
 check(["hosted","self-hosted"].includes(mode),"Runner mode must be hosted or self-hosted");
 check(typeof host==="string"&&host.length<=253&&(!host||/^[A-Za-z0-9][A-Za-z0-9.:-]*$/.test(host)),"Host reference must be a hostname or IP, not a URL, credential or command");
 if(mode==="hosted"){check(!label&&!host,"Hosted mode has no custom host or label");return {mode,labels:[...hosted],hostReference:""}}
 check(typeof label==="string"&&/^[a-z0-9][a-z0-9-]{1,62}$/.test(label)&&!["self-hosted","linux","windows","macos","x64","arm64"].includes(label),"Dedicated custom runner label required");
 return {mode,labels:["self-hosted","linux",label],hostReference:host};
}
export function runtimeSettings({schemaVersion=2,securityMode="standard",automation=runnerSettings(),cicd=null,modules=[]}={},catalog){
 check(schemaVersion===2,"Unsupported runtime schema; review migration instead of silently enabling modules");
 modules=moduleSelection(modules,catalog);
 const builds=modules.includes("cicd-management");
 check(builds||cicd===null,"CI/CD runner requires enabled CI/CD module");
 check(["standard","enhanced"].includes(securityMode),"Invalid security mode");
 const validate=r=>{check(r&&Array.isArray(r.labels)&&typeof r.hostReference==="string","Missing runner settings");const rebuilt=runnerSettings(r.mode,r.mode==="self-hosted"?r.labels[2]:"",r.hostReference);check(JSON.stringify(rebuilt.labels)===JSON.stringify(r.labels),"Noncanonical runner labels");return rebuilt};
 automation=validate(automation);cicd=builds?validate(cicd??runnerSettings()):null;
 if(automation.mode==="self-hosted"&&cicd?.mode==="self-hosted"){check(automation.labels[2]!==cicd.labels[2],"Automation and CI/CD must have separate labels");check(!automation.hostReference||!cicd.hostReference||automation.hostReference.toLowerCase()!==cicd.hostReference.toLowerCase(),"Automation and CI/CD must have separate hosts")}
 return {schemaVersion:2,securityMode,modules,automation,cicd};
}
export function runnerVariable(r){return JSON.stringify(r?.labels??[])}
export function verifyRegisteredRunner(list,r){
 if(r.mode==="hosted")return true;
 check(Array.isArray(list)&&list.some(x=>x.status==="online"&&x.os?.toLowerCase()==="linux"&&r.labels.every(l=>x.labels?.some(y=>y.name.toLowerCase()===l))),"No matching online Linux runner accessible to this repository; register it before switching");
 return true;
}
export async function askRunner(ask,role,current){
 const mode=(await ask(role+" runner — where should "+(role==="CI/CD"?"build and deployment":"automation")+" jobs run?\n  H = GitHub-hosted: GitHub provides a temporary machine; usage limits may apply. No dedicated server needed.\n  S = Self-hosted: use your own Linux runner. Registration is required before jobs can run.\n  Press Enter for "+(current?.mode==="self-hosted"?"S (Self-hosted)":"H (GitHub-hosted)")+" (default).\n  Your choice (H/S): ")).toLowerCase();
 const selected=mode|| (current?.mode==="self-hosted"?"s":"h");check(["h","s"].includes(selected),"Choose H or S");
 if(selected==="h")return runnerSettings();
 const label=await ask(role+" runner label — matches jobs to your registered runner. Press Enter to use "+(current?.labels?.[2]??("aio-"+role.toLowerCase().replace("/","")))+" (default): ");
 const host=await ask(role+" host name/IP — optional inventory note only; it does not connect or register the runner.\n  Enter = "+(current?.hostReference?"keep "+current.hostReference:"leave empty (default)")+"; type - to clear. Do not enter URLs or credentials.\n  Host name/IP: ");
 return runnerSettings("self-hosted",label||current?.labels?.[2]||("aio-"+role.toLowerCase().replace("/","")),host==="-"?"":host||current?.hostReference||"");
}
