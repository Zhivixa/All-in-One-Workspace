// Native owner CLI adapter. All endpoint construction is in workspace-access-policy.
import * as n from "./workspace-native.mjs";
export function ownerAccessAdapter(guard){
 return {get:p=>n.api(p),list:p=>n.listRest(p),optional:p=>{try{return n.api(p)}catch(e){if(/\bHTTP 404\b/.test(String(e.message)))return null;throw e}},
 guard,mutate:(path,method,body)=>n.api(path,method,body)};
}
