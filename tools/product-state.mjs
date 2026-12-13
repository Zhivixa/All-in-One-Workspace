// Operational catalog overlay preserves the immutable installation receipt and source files.
const check=(v,m)=>{if(!v)throw Error(m)};
export const productStatePath="config/deployment/product-state.json";
export function effectiveProductState(baseCompany,baseRegistry,baseRegistrySha,overlay){
 if(!overlay)return {company:baseCompany,registry:baseRegistry,records:{}};
 check(overlay.schemaVersion===1&&overlay.baseRegistrySha===baseRegistrySha&&overlay.organizationId===baseRegistry.organizationId&&overlay.bootstrapId===baseRegistry.bootstrapId&&overlay.sourceCommit===baseRegistry.sourceCommit&&overlay.company?.templateVersion===baseCompany.templateVersion&&overlay.registry?.organizationId===baseRegistry.organizationId&&overlay.registry?.bootstrapId===baseRegistry.bootstrapId&&overlay.registry?.sourceCommit===baseRegistry.sourceCommit&&overlay.registry?.prefix===baseRegistry.prefix,"Product state/installation identity mismatch");
 for(const kind of ["repositories","projects","teams"]){
  check(overlay.registry[kind]&&Object.entries(baseRegistry[kind]).every(([k,r])=>overlay.registry[kind][k]?.id===r.id),"Base native identity changed");
 }
 for(const kind of ["repositories","projects","products"]){
  check(Array.isArray(overlay.company[kind])&&new Set(overlay.company[kind].map(x=>x.key)).size===overlay.company[kind].length&&baseCompany[kind].every(x=>overlay.company[kind].some(y=>y.key===x.key)),"Base definition lost");
 }
 check(overlay.records&&Object.entries(overlay.records).every(([k,r])=>k===r.key&&r.status==="active"&&JSON.stringify(overlay.company.products.find(x=>x.key===k))===JSON.stringify(r)),"Operational product record mismatch");
 return {company:overlay.company,registry:overlay.registry,records:overlay.records};
}
