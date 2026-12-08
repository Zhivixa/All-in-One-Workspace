// Organization-local settings, no secrets or remote shell endpoints.
const check=(v,m)=>{if(!v)throw Error(m)};
export const moduleCatalog=Object.freeze({"schemaVersion":1,"core":[{"id":"business-management","name":"Business Management"},{"id":"product-management","name":"Product Management"},{"id":"project-management","name":"Project Management"},{"id":"documentation-management","name":"Documentation Management"},{"id":"system-administration","name":"System Administration"}],"optional":[{"id":"customer-support","name":"Customer Support","requires":[]},{"id":"software-engineering","name":"Software Engineering","requires":[]},{"id":"software-architecture","name":"Software Architecture","requires":["software-engineering"]},{"id":"code-review","name":"Code Review","requires":["software-engineering"]},{"id":"cicd-management","name":"CI/CD Management","requires":["software-engineering"]},{"id":"release-management","name":"Release Management","requires":[]},{"id":"hardware-engineering","name":"Hardware Engineering","requires":[]},{"id":"manufacturing-management","name":"Manufacturing Management","requires":[]},{"id":"quality-management","name":"Quality Management","requires":[]},{"id":"infrastructure-management","name":"Infrastructure Management","requires":[]},{"id":"it-management","name":"IT Management","requires":[]}],"authorization":"native-github-permissions-and-approved-operation-routes","disabledBehavior":"no module-specific operations; no deletion or permission changes","defaultOptional":[]});
export function moduleSelection(ids=[]){
 check(Array.isArray(ids)&&ids.every(x=>typeof x==="string")&&new Set(ids).size===ids.length,"Invalid or duplicate module selection");
 const known=new Set(moduleCatalog.optional.map(x=>x.id));check(ids.every(x=>known.has(x)),"Unknown or nonoptional module");
 const selected=new Set(ids);
 for(const m of moduleCatalog.optional)if(selected.has(m.id))check(m.requires.every(x=>selected.has(x)),"Missing dependency for "+m.id);
 return moduleCatalog.optional.filter(x=>selected.has(x.id)).map(x=>x.id);
}
export function moduleEnabled(settings,id){
 check(moduleCatalog.core.some(x=>x.id===id)||moduleCatalog.optional.some(x=>x.id===id),"Unknown module");
 return moduleCatalog.core.some(x=>x.id===id)||moduleSelection(settings.modules).includes(id);
}
export async function askModules(ask,current=[]){
 const previous=new Set(moduleSelection(current)),selected=[];
 for(const m of moduleCatalog.optional){
  if(!m.requires.every(x=>selected.includes(x)))continue;
  const answer=(await ask("Enable "+m.name+"? "+(previous.has(m.id)?"[Y/n]":"[y/N]")+" ")).toLowerCase();
  check(["","y","yes","n","no"].includes(answer),"Choose yes or no");
  if(answer?["y","yes"].includes(answer):previous.has(m.id))selected.push(m.id);
 }
 return moduleSelection(selected);
}
export const hosted=["ubuntu-latest"];
export function runnerSettings(mode="hosted",label="",host=""){
 check(["hosted","self-hosted"].includes(mode),"Runner mode must be hosted or self-hosted");
 check(typeof host==="string"&&host.length<=253&&(!host||/^[A-Za-z0-9][A-Za-z0-9.:-]*$/.test(host)),"Host reference must be a hostname or IP, not a URL, credential or command");
 if(mode==="hosted"){check(!label&&!host,"Hosted mode has no custom host or label");return {mode,labels:[...hosted],hostReference:""}}
 check(typeof label==="string"&&/^[a-z0-9][a-z0-9-]{1,62}$/.test(label)&&!["self-hosted","linux","windows","macos","x64","arm64"].includes(label),"Dedicated custom runner label required");
 return {mode,labels:["self-hosted","linux",label],hostReference:host};
}
export function runtimeSettings({schemaVersion=2,securityMode="standard",automation=runnerSettings(),cicd=null,modules=[]}={}){
 check(schemaVersion===2,"Unsupported runtime schema; review migration instead of silently enabling modules");
 modules=moduleSelection(modules);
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
 const mode=(await ask(role+" runner [H] GitHub-hosted / [S] Self-hosted (default "+(current?.mode==="self-hosted"?"S":"H")+"): ")).toLowerCase();
 const selected=mode|| (current?.mode==="self-hosted"?"s":"h");check(["h","s"].includes(selected),"Choose H or S");
 if(selected==="h")return runnerSettings();
 const label=await ask(role+" custom runner label ["+(current?.labels?.[2]??("aio-"+role.toLowerCase().replace("/","")))+"]: ");
 const host=await ask(role+" host name/IP (optional inventory reference; - clears; no URL or credentials) ["+(current?.hostReference??"")+"]: ");
 return runnerSettings("self-hosted",label||current?.labels?.[2]||("aio-"+role.toLowerCase().replace("/","")),host==="-"?"":host||current?.hostReference||"");
}
