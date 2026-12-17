// Fixed native operations, extracted from the verified legacy owner CLI; no executable entry point.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
const assert=(v,m)=>{if(!v)throw Error(m)};
const same=(a,b)=>typeof a==="string"&&typeof b==="string"&&a.toLowerCase()===b.toLowerCase();
const id=x=>/^[1-9][0-9]*$/.test(String(x??""));
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
export function blobSha(content){const b=Buffer.from(content,"utf8");return createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex")}
export function retryableRead(args,detail){
 const method=args.includes("--method")?args[args.indexOf("--method")+1]:"GET";
 return args[0]==="api"&&method==="GET"&&!args.includes("--input")&&/timeout|timed out|ETIMEDOUT|ECONNRESET|connectex|connection reset|connection refused|temporar(?:y|ily)|TLS handshake|unexpected EOF|HTTP (?:429|500|502|503|504)\b/i.test(detail);
}
function ghFailure(args,r){
 const method=args.includes("--method")?args[args.indexOf("--method")+1]:"GET";
 const endpoint=args[args.indexOf("--input")>=0?args.indexOf("--input")-1:args.length-1];
 const detail=[r.error?.message,r.stderr?.trim()].filter(Boolean).join(" | ").replace(/(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]+/g,"[redacted]").slice(0,1200);
 return {label:args[0]==="api"?method+" "+endpoint:args[0],detail};
}
function gh(args,body){
 for(let attempt=1;attempt<=3;attempt++){
  const r=spawnSync("gh",args,{encoding:"utf8",input:body===undefined?undefined:JSON.stringify(body),maxBuffer:32*1024*1024,timeout:60000,windowsHide:true});
  if(!r.error&&r.status===0)return r.stdout?.trim()??"";
  const {label,detail}=ghFailure(args,r);
  if(attempt<3&&retryableRead(args,detail)){
   console.warn("Temporary GitHub read failure ("+label+"); retry "+attempt+"/2.");
   Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,attempt*1000);continue;
  }
  throw Error("GitHub CLI failed ("+label+"): "+(detail||"exit "+r.status)+". Stop and reconcile before retrying.");
 }
}
let writeGate=null;
export function setNativeWriteGate(gate){assert(gate===null||typeof gate==="function","Invalid native write gate");writeGate=gate}
function api(endpoint,method="GET",body){
 if(method!=="GET"&&writeGate)writeGate(endpoint,method,body);
 const args=["api","--hostname","github.com","--method",method,"-H","Accept: application/vnd.github+json","-H","X-GitHub-Api-Version: 2022-11-28",endpoint];
 if(body!==undefined)args.push("--input","-");
 const result=gh(args,body);return result?JSON.parse(result):null;
}
function inventory(org){
 const data=JSON.parse(gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp","orgs/"+org+"/repos?type=all&per_page=100"]));
 assert(Array.isArray(data)&&data.every(Array.isArray),"Incomplete repository inventory");
 return data.flat();
}
function branchCommit(target,r){
 const ref=api("repos/"+target+"/git/ref/heads/"+encodeURIComponent(r.default_branch));
 return api("repos/"+target+"/git/commits/"+ref.object.sha);
}
function treeMap(target,sha){
 const t=api("repos/"+target+"/git/trees/"+sha+"?recursive=1");assert(!t.truncated,"Incomplete target tree");
 const map=new Map();
 for(const e of t.tree){if(e.type==="tree")continue;assert(e.type==="blob"&&e.mode==="100644","Unexpected target file type: "+e.path);map.set(e.path,e.sha)}
 return map;
}
function verifyFiles(map,files){for(const [p,c] of files)assert(map.get(p)===blobSha(c),"Installed/proposed file hash mismatch: "+p)}

function listRest(endpoint){
 const data=JSON.parse(gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp",endpoint+(endpoint.includes("?")?"&":"?")+"per_page=100"]));
 assert(Array.isArray(data)&&data.every(Array.isArray),"Incomplete REST inventory");
 return data.flat();
}
function gql(query,variables={}){
 const r=api("graphql","POST",{query,variables});
 assert(!r.errors?.length&&r.data,"GraphQL request failed; check scope and live schema");
 return r.data;
}
function mutation(name,type,input,selection){
 // Internal fixed mutation names and selections only. No externally supplied API relay.
 return gql("mutation($input:"+type+"!){"+name+"(input:$input){"+selection+"}}",{input})[name];
}
function orgProjects(login){
 const all=[];let cursor=null,owner;
 do{
  const r=gql("query($login:String!,$cursor:String){organization(login:$login){id login projectsV2(first:100,after:$cursor){nodes{id title number public closed} pageInfo{hasNextPage endCursor}}}}",{login,cursor}).organization;
  assert(r&&same(r.login,login),"Project organization mismatch");owner=r.id;
  all.push(...r.projectsV2.nodes);cursor=r.projectsV2.pageInfo.hasNextPage?r.projectsV2.pageInfo.endCursor:null;
 }while(cursor);
 return {owner,all};
}
function verifyPrivateRepo(r,o,name,bound){
 assert(r&&String(r.owner?.id)===o.organizationId&&same(r.owner?.login,o.organization)&&r.name===name&&r.private===true&&r.visibility==="private"&&r.permissions?.admin===true&&!r.archived&&!r.fork&&id(r.id),"Private repository verification failed: "+name);
 if(bound)assert(String(r.id)===String(bound.id),"Repository ID drift: "+name);
}
function installFiles(target,r,files){
 const parent=branchCommit(target,r),current=treeMap(target,parent.tree.sha),entries=[];
 for(const [path,content] of files){
  if(current.has(path)){assert(current.get(path)===blobSha(content),"Existing file drift: "+target+"/"+path)}
  else entries.push({path,mode:"100644",type:"blob",content});
 }
 if(entries.length){
  const t=api("repos/"+target+"/git/trees","POST",{base_tree:parent.tree.sha,tree:entries});verifyFiles(treeMap(target,t.sha),files);
  const c=api("repos/"+target+"/git/commits","POST",{message:"Install reviewed AIO repository assets",tree:t.sha,parents:[parent.sha]});
  assert(branchCommit(target,r).sha===parent.sha,"Concurrent repository change");
  api("repos/"+target+"/git/refs/heads/"+encodeURIComponent(r.default_branch),"PATCH",{sha:c.sha,force:false});
 }
 verifyFiles(treeMap(target,branchCommit(target,r).tree.sha),files);
}
export function desiredLabels(master,role,products){
 const m=new Map();
 function add(name,color,description){m.set(name,{name,color,description})}
 for(const w of master.workflows.filter(w=>role.workflows.includes(w.key))){
  add("workflow:"+w.key,"1d76db","Canonical workflow");
  for(const s of w.stages)add("stage:"+slug(s),"5319e7","Canonical workflow stage");
 }
 for(const t of master.types.filter(t=>t.template&&role.forms.includes(t.template)))add("type:"+slug(t.name),"0e8a16","Logical work item type");
 for(const p of products)add("product:"+p.key,"0052cc","Product association");
 return [...m.values()];
}
function configureLabels(target,labels){
 const old=listRest("repos/"+target+"/labels");
 for(const x of labels){
  const found=old.find(y=>same(y.name,x.name));
  if(found){assert(found.name===x.name&&found.color.toLowerCase()===x.color.toLowerCase()&&found.description===x.description,"Label drift: "+target+"/"+x.name);continue}
  api("repos/"+target+"/labels","POST",x);
 }
 const verified=listRest("repos/"+target+"/labels");
 for(const x of labels)assert(verified.some(y=>y.name===x.name&&y.color.toLowerCase()===x.color.toLowerCase()&&y.description===x.description),"Label verification failed");
}
function readProject(projectId,owner){
 const r=gql("query($id:ID!){node(id:$id){... on ProjectV2{id title public closed owner{... on Organization{id}} fields(first:100){nodes{... on ProjectV2Field{id name dataType} ... on ProjectV2SingleSelectField{id name dataType options{id name color description}} ... on ProjectV2IterationField{id name dataType}} pageInfo{hasNextPage}}}}}",{id:projectId}).node;
 assert(r&&r.owner?.id===owner&&r.public===false&&!r.closed&&!r.fields.pageInfo.hasNextPage,"Project scope, visibility or inventory invalid");
 return r;
}
const optionsFor=names=>names.map(name=>({name,color:"GRAY",description:"AIO "+name}));
function ensureFields(project,profile,master,products,owner,previous=[]){
 let p=readProject(project.id,owner);
 if(profile.statusOptions.length){
  const status=p.fields.nodes.find(f=>f.name==="Status");
  assert(status?.dataType==="SINGLE_SELECT","Native Status field missing");
  if(JSON.stringify(status.options.map(x=>x.name))!==JSON.stringify(profile.statusOptions)){
   // Only replace initial default status options on an empty managed project.
   const count=gql("query($id:ID!){node(id:$id){... on ProjectV2{items(first:1){totalCount}}}}",{id:project.id}).node.items.totalCount;
   assert(count===0&&!previous.some(f=>f.name==="Status")&&JSON.stringify(status.options.map(x=>x.name))===JSON.stringify(["Todo","In Progress","Done"]),"Status drift or unexpected initial options; no destructive update");
   mutation("updateProjectV2Field","UpdateProjectV2FieldInput",{fieldId:status.id,singleSelectOptions:optionsFor(profile.statusOptions)},"projectV2Field{... on ProjectV2SingleSelectField{id}}");
  }
 }
 for(const key of profile.fieldKeys){
  const f=master.fields.find(x=>x.key===key);assert(f,"Unknown field");
  assert(!["customer-name","customer-email"].includes(key),"Restricted customer fields cannot enter Projects");
  const names=key==="product"?products.map(x=>x.name):f.options;
  const dataType=f.type==="select"?"SINGLE_SELECT":"TEXT";
  p=readProject(project.id,owner);
  const matches=p.fields.nodes.filter(x=>x.name===f.name);assert(matches.length<=1,"Duplicate field");
  if(matches.length){
   assert(matches[0].dataType===dataType&&(!names.length||JSON.stringify(matches[0].options.map(x=>x.name))===JSON.stringify(names)),"Field drift: "+f.name);
  }else{
   const input={projectId:project.id,name:f.name,dataType};
   if(dataType==="SINGLE_SELECT")input.singleSelectOptions=optionsFor(names);
   mutation("createProjectV2Field","CreateProjectV2FieldInput",input,"projectV2Field{... on ProjectV2Field{id} ... on ProjectV2SingleSelectField{id}}");
  }
 }
 p=readProject(project.id,owner);
 if(profile.statusOptions.length)assert(JSON.stringify(p.fields.nodes.find(f=>f.name==="Status")?.options?.map(x=>x.name))===JSON.stringify(profile.statusOptions),"Status readback mismatch");
 const needed=new Set([...profile.fieldKeys.map(k=>master.fields.find(f=>f.key===k).name),...(profile.statusOptions.length?["Status"]:[])]);
 const result=p.fields.nodes.filter(f=>needed.has(f.name));
 assert(result.length===needed.size,"Field readback incomplete");
 for(const old of previous)assert(result.some(f=>f.id===old.id&&f.name===old.name),"Bound project field drift");
 return result.map(f=>({id:f.id,name:f.name,dataType:f.dataType,options:f.options?.map(x=>({id:x.id,name:x.name}))??[]}));
}

function projectStructure(id,owner){
 readProject(id,owner);
 const p=gql("query($id:ID!){node(id:$id){... on ProjectV2{repositories(first:100){nodes{id} pageInfo{hasNextPage}} views(first:100){nodes{id name layout} pageInfo{hasNextPage}}}}}",{id}).node;
 assert(p&&!p.repositories.pageInfo.hasNextPage&&!p.views.pageInfo.hasNextPage,"Project links or views inventory incomplete");
 return p;
}
function configureProjectStructure(p,profile,blueprint,state,owner){
 const bound=state.projects[p.key];let current=projectStructure(bound.id,owner);
 const repoIds=p.repositoryKeys.map(k=>{const r=state.repositories[k];assert(r?.nodeId,"Missing bound repository for project");return r.nodeId});
 assert(current.repositories.nodes.every(r=>repoIds.includes(r.id)),"Unexpected project repository link");
 for(const repositoryId of repoIds)if(!current.repositories.nodes.some(r=>r.id===repositoryId))mutation("linkProjectV2ToRepository","LinkProjectV2ToRepositoryInput",{projectId:bound.id,repositoryId},"repository{id}");
 current=projectStructure(bound.id,owner);
 assert(repoIds.every(id=>current.repositories.nodes.some(r=>r.id===id)),"Project repository link readback failed");
 bound.repositoryNodeIds=repoIds;
 const views=[];
 for(const name of profile.views){
  const spec=blueprint.viewDefinitions.find(v=>v.name===name);assert(spec,"Unknown view definition");
  const layout={table:"TABLE_LAYOUT",board:"BOARD_LAYOUT",roadmap:"ROADMAP_LAYOUT"}[spec.layout];assert(layout,"Unsupported view layout");
  const matches=current.views.nodes.filter(v=>v.name===name);assert(matches.length<=1,"Duplicate view");
  let view=matches[0];
  if(view)assert(view.layout===layout,"View layout drift");
  else{
   view=mutation("createProjectV2View","CreateProjectV2ViewInput",{projectId:bound.id,name,layout},"projectV2View{id name layout}").projectV2View;
   assert(view.name===name&&view.layout===layout,"View creation mismatch");
  }
  const old=bound.views?.find(v=>v.name===name);if(old)assert(old.id===view.id,"Bound view ID drift");
  views.push({id:view.id,name,layout});
 }
 current=projectStructure(bound.id,owner);
 assert(views.every(v=>current.views.nodes.some(x=>x.id===v.id&&x.name===v.name&&x.layout===v.layout)),"View readback failed");
 bound.views=views;
}



export {api,gh,inventory,branchCommit,treeMap,listRest,gql,mutation,orgProjects,verifyPrivateRepo,installFiles,configureLabels,readProject,ensureFields,configureProjectStructure,projectStructure};
export function verifyOwner(organization,organizationId,expectedActor){
 const actor=api("user"),org=api("orgs/"+organization),member=api("user/memberships/orgs/"+organization);
 assert(String(org.id)===organizationId&&same(org.login,organization)&&!same(organization,"Zhivixa")&&organizationId!=="362847975"&&member.state==="active"&&member.role==="admin"&&String(member.organization?.id)===organizationId&&String(member.user?.id)===String(actor.id)&&(!expectedActor||String(actor.id)===expectedActor),"Verified organization owner required");
 assert(org.default_repository_permission==="none","Organization base permission must be None; do not change it implicitly");
 return {actor,org};
}
export function ownerOnlyRepository(target,actorId){
 const collaborators=listRest("repos/"+target+"/collaborators?affiliation=all"),teams=listRest("repos/"+target+"/teams");
 assert(collaborators.some(x=>String(x.id)===actorId&&x.permissions?.admin===true)&&collaborators.every(x=>String(x.id)===actorId)&&teams.length===0,"Repository has additional collaborators or teams; separate access-policy acceptance required");
 return true;
}
export function readBoundJson(target,path,ref){const f=api("repos/"+target+"/contents/"+path+"?ref="+encodeURIComponent(ref));assert(f.type==="file"&&f.encoding==="base64","Invalid bound JSON");const content=Buffer.from(f.content,"base64").toString("utf8");assert(blobSha(content)===f.sha,"Blob hash mismatch");return JSON.parse(content)}
export function commitFiles(target,repo,parent,changes,message,documentNavigation=false){
 const old=treeMap(target,parent.tree.sha);
 assert(branchCommit(target,repo).sha===parent.sha,"Concurrent change");
 for(const p of changes.keys())assert((documentNavigation&&(/^(document-center|public-help|[a-z0-9-]+-help)$/.test(repo.name))&&["README.md","company/README.md","policies/README.md","procedures/README.md","knowledge-base/README.md"].includes(p))||p==="custom/runtime-settings.json"||p==="registry/resources.json"||p==="installed-version.json"||p.startsWith("core/")||p.startsWith("catalog/")||p.startsWith("registry/")||p.startsWith(".github/workflows/"),"Unexpected managed path");
 const entries=[...changes].map(([path,content])=>({path,mode:"100644",type:"blob",...(content===null?{sha:null}:{content})}));
 if(!entries.length)return parent.sha;
 const t=api("repos/"+target+"/git/trees","POST",{base_tree:parent.tree.sha,tree:entries}),after=treeMap(target,t.sha);
 assert([...changes].every(([p,c])=>c===null?!after.has(p):after.get(p)===blobSha(c)),"Proposed tree mismatch");
 assert([...old].every(([p,s])=>changes.has(p)||after.get(p)===s)&&[...after].every(([p])=>old.has(p)||changes.has(p)),"Unrelated tree changed");
 const c=api("repos/"+target+"/git/commits","POST",{message,tree:t.sha,parents:[parent.sha]});
 assert(branchCommit(target,repo).sha===parent.sha,"Concurrent branch change");
 api("repos/"+target+"/git/refs/heads/"+encodeURIComponent(repo.default_branch),"PATCH",{sha:c.sha,force:false});
 assert(branchCommit(target,repo).sha===c.sha,"Commit readback failed");return c.sha;
}


