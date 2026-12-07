// Canonical label inventory and snapshot audit, shared by planner and new installer pins.
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const check=(v,m)=>{if(!v)throw Error(m)};
export function labelsFor(master,company,role,repoKey,policy){
 check(policy?.schemaVersion===1&&policy.compatibleTemplateVersion===master.templateVersion,"Canonical policy version mismatch");
 const types=policy.roleAllowedTypes?.[role.key];
 check(Array.isArray(types)&&new Set(types).size===types.length&&types.every(t=>master.types.some(x=>x.name===t))&&(role.workflows.length>0||types.length===0),"Invalid role/type policy: "+role.key);
 check(role.workflows.every(k=>master.workflows.some(w=>w.key===k)),"Unknown role workflow");
 const out=new Map();const add=(name,color,description)=>out.set(name,{name,color,description});
 for(const key of role.workflows){const w=master.workflows.find(x=>x.key===key);add("workflow:"+key,"5319E7","Workflow: "+w.name);for(const s of w.stages)add("stage:"+slug(s),"1D76DB","Canonical stage: "+s)}
 if(role.workflows.length){for(const t of master.types){if(!policy.roleAllowedTypes[role.key].includes(t.name))continue;add("type:"+slug(t.name),"0E8A16","Logical work type: "+t.name)}
 for(const p of company.products)if(role.key==="customer-support"||p.repositoryKeys.includes(repoKey))add("product:"+p.key,"BFD4F2","Product: "+p.name);
 const keys=role.key==="customer-support"?["communication-channel","support-level"]:["software","hardware","manufacturing","product-planning"].includes(role.key)?["severity"]:[];
 for(const f of master.fields.filter(x=>keys.includes(x.key)))for(const o of f.options)add(f.key+":"+slug(o),"FBCA04",f.name+": "+o)}
 return [...out.values()].sort((a,b)=>a.name.localeCompare(b.name));
}


export function auditRules(master,company,role,repoKey,policy){
 const labels=labelsFor(master,company,role,repoKey,policy).map(x=>x.name);
 const values=prefix=>labels.filter(x=>x.startsWith(prefix+":")).map(x=>x.slice(prefix.length+1));
 return {workflows:master.workflows.filter(w=>role.workflows.includes(w.key)).map(w=>({key:w.key,stages:w.stages.map(slug),terminal:slug(w.terminal)})),types:values("type"),products:values("product"),fields:Object.fromEntries(["severity","communication-channel","support-level"].map(k=>[k,values(k)]))};
}
export function auditSnapshot(issue,rules){
 if(issue.pull_request||!["open","closed"].includes(issue.state)||!Array.isArray(issue.labels))throw Error("Expected native issue snapshot");
 const labels=issue.labels.map(x=>typeof x==="string"?x:x.name);
 if(labels.some(x=>typeof x!=="string")||new Set(labels).size!==labels.length)throw Error("Invalid or duplicate labels");
 const group=p=>labels.filter(x=>x.startsWith(p+":")).map(x=>x.slice(p.length+1));
 const [w,s,t,p]=["workflow","stage","type","product"].map(group);
 const wf=rules.workflows.find(x=>x.key===w[0]);
 if(w.length!==1||!wf||s.length!==1||!wf.stages.includes(s[0])||t.length!==1||!rules.types.includes(t[0])||p.length>1||p.some(x=>!rules.products.includes(x)))throw Error("Canonical label validation failed");
 for(const [field,allowed] of Object.entries(rules.fields)){const v=group(field);if(v.length>1||v.some(x=>!allowed.includes(x)))throw Error("Invalid canonical field: "+field)}
 if((issue.state==="closed")!==(s[0]===wf.terminal))throw Error("Issue state does not match terminal stage");
 return true;
}
export function labelDelta(current,desired){
 check(Array.isArray(current)&&Array.isArray(desired),"Invalid label inventory");
 const names=new Map();
 for(const x of current){check(typeof x.name==="string"&&!names.has(x.name.toLowerCase()),"Duplicate live label");names.set(x.name.toLowerCase(),x)}
 const wanted=new Set(desired.map(x=>x.name.toLowerCase()));
 const add=[],retain=[],review=[];
 for(const x of desired){const old=names.get(x.name.toLowerCase());if(!old)add.push(x);else if(old.name!==x.name||old.color.toLowerCase()!==x.color.toLowerCase()||old.description!==x.description)review.push({name:x.name,reason:"Existing metadata differs; retain, do not overwrite"});else retain.push(x.name)}
 for(const x of current)if(/^(workflow|stage|type|product|severity|communication-channel|support-level):/.test(x.name)&&!wanted.has(x.name.toLowerCase()))review.push({name:x.name,reason:"Legacy classification; retain pending issue review"});
 return {add,retain,review,canApply:false};
}
