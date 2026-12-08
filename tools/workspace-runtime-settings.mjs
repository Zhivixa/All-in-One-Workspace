// Organization-local settings, no secrets or remote shell endpoints.
const check=(v,m)=>{if(!v)throw Error(m)};
export const hosted=["ubuntu-latest"];
export function runnerSettings(mode="hosted",label="",host=""){
 check(["hosted","self-hosted"].includes(mode),"Runner mode must be hosted or self-hosted");
 check(typeof host==="string"&&host.length<=253&&(!host||/^[A-Za-z0-9][A-Za-z0-9.:-]*$/.test(host)),"Host reference must be a hostname or IP, not a URL, credential or command");
 if(mode==="hosted"){check(!label&&!host,"Hosted mode has no custom host or label");return {mode,labels:[...hosted],hostReference:""}}
 check(typeof label==="string"&&/^[a-z0-9][a-z0-9-]{1,62}$/.test(label)&&!["self-hosted","linux","windows","macos","x64","arm64"].includes(label),"Dedicated custom runner label required");
 return {mode,labels:["self-hosted","linux",label],hostReference:host};
}
export function runtimeSettings({securityMode="standard",automation=runnerSettings(),cicd=runnerSettings()}={}){
 check(["standard","enhanced"].includes(securityMode),"Invalid security mode");
 const validate=r=>{check(r&&Array.isArray(r.labels)&&typeof r.hostReference==="string","Missing runner settings");const rebuilt=runnerSettings(r.mode,r.mode==="self-hosted"?r.labels[2]:"",r.hostReference);check(JSON.stringify(rebuilt.labels)===JSON.stringify(r.labels),"Noncanonical runner labels");return rebuilt};
 automation=validate(automation);cicd=validate(cicd);
 if(automation.mode==="self-hosted"&&cicd.mode==="self-hosted"){check(automation.labels[2]!==cicd.labels[2],"Automation and CI/CD must have separate labels");check(!automation.hostReference||!cicd.hostReference||automation.hostReference.toLowerCase()!==cicd.hostReference.toLowerCase(),"Automation and CI/CD must have separate hosts")}
 return {schemaVersion:1,securityMode,automation,cicd};
}
export function runnerVariable(r){return JSON.stringify(r.labels)}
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
