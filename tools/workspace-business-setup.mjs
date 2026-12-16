// Business-facing onboarding and stable internal keys. No GitHub writes.
import {createHash} from "node:crypto";
const check=(v,m)=>{if(!v)throw Error(m)},hash=s=>createHash("sha256").update(s).digest("hex").slice(0,10);
export function businessKey(value,max=42){
 check(typeof value==="string"&&value.trim().length>0&&value.trim().length<=100&&!/[\x00-\x1f\x7f]/.test(value),"Invalid business name");
 const original=value.trim(),slug=original.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const safe=slug||"item-"+hash(original);
 return safe.length<=max?safe:safe.slice(0,max-11).replace(/-+$/,"")+"-"+hash(original);
}
export function scopedProjectKey(productKey,name){return businessKey(productKey+"-"+businessKey(name),42)}
async function yes(ask,p,defaultYes=false){const a=(await ask(p+"\n  Y = Yes; N = No. Press Enter for "+(defaultYes?"Yes (default)":"No (default)")+".\n  Your choice: ")).toLowerCase();check(["","y","yes","n","no"].includes(a),"Choose yes or no");return a?["y","yes"].includes(a):defaultYes}
const modulesByTemplate={"software-development":["software-engineering","software-architecture","code-review"],"website-development":["software-engineering"],"shared-component":["software-engineering"],"hardware-engineering":["hardware-engineering"],"customer-support":["customer-support"],"manufacturing":["manufacturing-management"],"quality-management":["quality-management"],"it-management":["it-management"],"infrastructure":["infrastructure-management"],"release-management":["release-management"]};
export function suggestedModules(requests,defs,product,catalog){
 const selected=new Set();
 const add=t=>{for(const x of modulesByTemplate[t]??[])selected.add(x)};
 for(const r of requests)if(r.kind==="project")add(r.request.template);else for(const c of product.components)if(({...product.typeDefaults[r.request.type],...r.request.components})[c.key])add(defs.productComponents[c.key]);
 for(const m of [...catalog.optional].reverse())if(selected.has(m.id))for(const d of m.requires)selected.add(d);
 return catalog.optional.filter(m=>selected.has(m.id)).map(m=>m.id);
}
export async function askBusinessSetup(ask,defs,product,log=console.log){
 const products=[],requests=[],used=new Set();
 const addProduct=async()=>{const name=await ask("Product name (e.g. Sample Product). Press Enter without typing to finish adding products: ");if(!name)return false;const key=businessKey(name);check(!used.has(key)&&!["general","shared","constructor","prototype"].includes(key),"Duplicate or reserved product name");used.add(key);products.push({name,key});return true};
 log("Initial organization setup is optional. You can add Products and Projects later through approved native operations. Repository names and allocation are automatic.");
 while(products.length<20&&await addProduct()){}
 const extra=async(productIdentity)=>{
  const templates=defs.projectTemplates.filter(t=>!productIdentity||t.key!=="shared-component");
  for(let count=0;count<20;count++){
   if(!await yes(ask,"Add "+(productIdentity?"another project for "+productIdentity.name:"another company-wide or common-component project")+"?"))break;
   log(templates.map((t,i)=>(i+1)+". "+t.name).join("\n"));
   const selection=Number(await ask("Enter a project type number from the list (required; no default): "));check(Number.isInteger(selection)&&selection>=1&&selection<=templates.length,"Invalid project type");
   const name=await ask("Enter a name for this project (required; no default): "),t=templates[selection-1],key=productIdentity?scopedProjectKey(productIdentity.key,name):businessKey(name);
   requests.push({kind:"project",request:{key,name:productIdentity?productIdentity.name+" — "+name:name,template:t.key,...(productIdentity?{productKey:productIdentity.key}:{})}});
  }
 };
 for(const p of products){
  const types=product.productTypes;log("Product: "+p.name+" — "+types.map((t,i)=>(i+1)+". "+t+" — "+({software:"applications and software",hardware:"physical devices and engineering",hybrid:"software and hardware together",service:"services and operations"}[t]??"custom product type")).join("\n  "));
  const i=Number(await ask("Enter the product type number (required; no default). This selects suggested projects, which you can customize next: "));check(Number.isInteger(i)&&i>=1&&i<=types.length,"Invalid product type");
  const type=types[i-1],components={},projectNames={};
  for(const c of product.components){
   components[c.key]=await yes(ask,"Create a "+c.name+" project for "+p.name+" now? No = skip; it can be added later.",product.typeDefaults[type][c.key]);
   if(components[c.key]){const name=await ask("Project name (Enter = use "+c.name+" with the product name): ");if(name)projectNames[c.key]=p.name+" — "+name}
  }
  check(Object.values(components).some(Boolean),"Select at least one initial project for "+p.name+"; otherwise omit the product and create it later");
  requests.push({kind:"product",request:{...p,type,components,projectNames}});
  await extra(p);
 }
 log("Company-wide projects (optional):");
 for(const t of defs.projectTemplates.filter(t=>["customer-support","it-management","quality-management","marketing","general-operations","documentation","infrastructure","website-management"].includes(t.key))){
  if(await yes(ask,"Create a company-wide "+t.name+" project now? No = skip; you can add it later.")){const name=await ask("Project name (Enter = "+t.name+"): ")||t.name;requests.push({kind:"project",request:{key:businessKey(name),name,template:t.key}})}
 }
 await extra(null);
 return requests;
}
