// Native owner CLI adapter. All endpoint construction is in workspace-access-policy.
import * as n from "./workspace-native.mjs";
export function ownerAccessAdapter(guard){
 return {get:p=>n.api(p),list:p=>n.listRest(p),optional:p=>{try{return n.api(p)}catch(e){if(/\bHTTP 404\b/.test(String(e.message)))return null;throw e}},
 teamRepository:p=>{try{const r=JSON.parse(n.gh(["api","--hostname","github.com","--method","GET","-H","Accept: application/vnd.github.v3.repository+json","-H","X-GitHub-Api-Version: 2022-11-28",p]));return {id:r.id,node_id:r.node_id,permissions:r.permissions}}catch(e){if(/\bHTTP 404\b/.test(String(e.message)))return null;throw e}},
 guard,mutate:(path,method,body)=>n.api(path,method,body)};
}
