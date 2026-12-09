// Document routing and publication metadata. No private-to-public copy or native writes.
import {businessKey} from "./workspace-business-setup.mjs";
const check=(v,m)=>{if(!v)throw Error(m)},id=x=>typeof x==="string"&&/^[1-9][0-9]*$/.test(x),safe=x=>typeof x==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x)&&x.length<=80;
export const privateCenter="document-center",publicCenter="public-help";
export function docRegistry(registry){return registry.documentation??{schemaVersion:1,internal:null,publicHub:null,publicGuides:{}}}
export function docAssets(project){
 check(safe(project.key),"Invalid project identity for document routing");
 return new Map([["docs/README.md","# Project documentation\n\nKeep canonical technical documents next to their work and source. Organize by architecture, specifications, decisions, guides and test evidence as needed. Use the organization Document Center through authorized discovery; do not copy restricted links into its broad catalog.\n"],["docs/catalog/"+project.key+".json",JSON.stringify({schemaVersion:1,projectKey:project.key,title:project.title,productKey:project.productKey,root:"docs/",visibility:"private"},null,2)+"\n"]]);
}
export const internalReadme="# Document Center\n\nInternal company knowledge and authorized navigation.\n\n- [Company knowledge](company/README.md)\n- [Policies](policies/README.md)\n- [Procedures](procedures/README.md)\n- [Knowledge base](knowledge-base/README.md)\n- [Find product and project documentation](catalog/README.md)\n\nOne canonical document per subject. Product guides belong in their product documentation project; technical documents stay beside their source/work. Use the AI Assistant to discover registered documentation within repositories you can read. Do not publish private document names, links, metadata, or copies here unless every reader is authorized.\n";
export const internalCatalog="# Authorized document discovery\n\nThe Assistant lists only repositories accessible to the current GitHub identity in this organization, reads their docs/catalog/ markers at an exact revision, and returns authorized documents and links. Owners can verify against the protected registry. No private registry is copied here; this page is not a complete global index. Never treat a folder or a filtered list as an access boundary.\n";
export function publicGuideSpec(registry,productKey,publicTitle){
 check(safe(productKey)&&Object.hasOwn(registry.products,productKey)&&registry.products[productKey].status==="active","Registered active product required");
 check(typeof publicTitle==="string"&&publicTitle.trim().length>0&&publicTitle.trim().length<=100&&!/[\x00-\x1f\x7f\[\]<>|]/.test(publicTitle),"Invalid explicitly public display title");
 const name=businessKey(publicTitle)+"-help";
 check(name!==publicCenter&&!name.startsWith("aio-workspace-"),"Reserved public help name");
 return {productKey,publicTitle:publicTitle.trim(),name};
}
export function renderPublicHub(org,entries){
 check(typeof org==="string"&&/^[a-z0-9][a-z0-9-]{0,38}$/i.test(org),"Invalid organization");
 const guides=Object.values(entries).filter(x=>x.status==="published");
 for(const g of guides)check(safe(g.name)&&id(g.id)&&typeof g.publicTitle==="string"&&!/[\x00-\x1f\x7f\[\]<>|]/.test(g.publicTitle),"Invalid approved public guide");
 const esc=s=>s.replace(/[\\*_#`]/g,"\\$&");
 return "# Public Help Center\n\nPublic product help and approved resources.\n\n"+(guides.length?guides.sort((a,b)=>a.publicTitle.localeCompare(b.publicTitle)).map(g=>"- ["+esc(g.publicTitle)+"](https://github.com/"+org+"/"+g.name+"/wiki)").join("\n"):"No public product guides have been published yet.")+"\n";
}

export function publicResourceSpec(publicTitle){
 check(typeof publicTitle==="string"&&publicTitle.trim().length>0&&publicTitle.trim().length<=100&&!/[\x00-\x1f\x7f\[\]<>|]/.test(publicTitle),"Invalid explicitly public resource title");
 const key=businessKey(publicTitle),name="resource-"+key+"-help";
 check(safe(name),"Invalid public resource name");
 return {productKey:"resource:"+key,publicTitle:publicTitle.trim(),name};
}
export function documentReference(org,repository,commit,marker,path){
 check(typeof org==="string"&&/^[a-z0-9][a-z0-9-]{0,38}$/i.test(org)&&safe(repository)&&/^[a-f0-9]{40}$/.test(commit),"Invalid document reference scope");
 check(marker?.schemaVersion===1&&safe(marker.projectKey)&&marker.root==="docs/"&&marker.visibility==="private"&&typeof marker.title==="string"&&marker.title.length>0&&marker.title.length<=100&&(marker.productKey===null||safe(marker.productKey))&&path==="docs/catalog/"+marker.projectKey+".json","Invalid document marker");
 return {projectKey:marker.projectKey,title:marker.title,productKey:marker.productKey,repository,commit,url:"https://github.com/"+org+"/"+repository+"/tree/"+commit+"/docs"};
}
