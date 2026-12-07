function check(ok,message){if(!ok)throw Error(message)}

function validateManifest(manifest,blueprint){
 check(manifest.schemaVersion===1&&typeof manifest.organization?.login==="string"&&/^[a-z0-9][a-z0-9-]{0,38}$/i.test(manifest.organization.login)&&/^[0-9]+$/.test(manifest.organization.id),"Invalid target organization");
 check(typeof manifest.prefix==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*-$/.test(manifest.prefix),"Required isolation prefix");
 check(Array.isArray(manifest.repositories)&&manifest.repositories.length>0&&manifest.repositories.length<=30,"Invalid repository count");
 check(manifest.bindings&&typeof manifest.bindings==="object"&&!Array.isArray(manifest.bindings),"Missing ID bindings");
 const names=new Set(),keys=new Set(),ids=new Set(),roles=new Map(blueprint.repositoryRoles.map(x=>[x.key,x]));
 for(const r of manifest.repositories){
  check(typeof r.key==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.key)&&!keys.has(r.key),"Invalid or duplicate semantic key");
  check(typeof r.name==="string"&&r.name===manifest.prefix+r.key&&r.name.length<=100&&!names.has(r.name.toLowerCase()),"Invalid or duplicate repository name");
  check(roles.has(r.role),"Unknown repository role: "+r.role);
  check(r.visibility===undefined||r.visibility==="private","Only private repositories allowed");
  keys.add(r.key);names.add(r.name.toLowerCase());
 }
 for(const [key,id] of Object.entries(manifest.bindings)){check(keys.has(key)&&typeof id==="string"&&/^[0-9]+$/.test(id)&&!ids.has(id),"Invalid binding");ids.add(id)}
 return manifest.repositories.map(r=>({key:r.key,name:r.name,role:r.role,boundId:Object.hasOwn(manifest.bindings,r.key)?manifest.bindings[r.key]:null,body:{name:r.name,description:"All-in-One Workspace POC | "+roles.get(r.role).description,private:true,auto_init:true,has_issues:true,has_wiki:false}}));
}

function verifyRepository(data,manifest,entry){
 check(data&&String(data.owner?.id)===manifest.organization.id&&String(data.owner?.login).toLowerCase()===manifest.organization.login.toLowerCase(),"Unexpected repository owner");
 check(data.name===entry.name&&data.private===true&&data.visibility==="private"&&/^[0-9]+$/.test(String(data.id)),"Repository identity or visibility mismatch");
 if(entry.boundId)check(String(data.id)===entry.boundId,"Bound repository ID mismatch");
 return {key:entry.key,id:String(data.id),nodeId:data.node_id??null,name:data.name,url:data.html_url,role:entry.role};
}

async function provision(manifest,blueprint,request,report){
 const entries=validateManifest(manifest,blueprint),org=encodeURIComponent(manifest.organization.login),result=[];
 for(const entry of entries){
  const path="/repos/"+org+"/"+encodeURIComponent(entry.name);
  const existing=await request("GET",path,undefined,[200,404]);
  if(existing.status===200){
   check(entry.boundId,"Unbound name collision: "+entry.name+"; no automatic adoption");
   const verified=verifyRepository(existing.data,manifest,entry);result.push({...verified,decision:"EXISTS_VERIFIED"});
  }else check(!entry.boundId,"Bound repository missing: "+entry.name+"; do not recreate");
 }
 for(const entry of entries.filter(e=>!e.boundId)){
  const response=await request("POST","/orgs/"+org+"/repos",entry.body,[201]);
  const receipt=verifyRepository(response.data,manifest,entry);
  report({...receipt,decision:"CREATED_RESPONSE"}); // Preserve ID even if readback subsequently fails.
  const current=await request("GET","/repos/"+org+"/"+encodeURIComponent(entry.name),undefined,[200]);
  const verified=verifyRepository(current.data,manifest,{...entry,boundId:receipt.id});
  const item={...verified,decision:"CREATED_VERIFIED"};result.push(item);report(item);
 }
 return result;
}
export { check, validateManifest, verifyRepository, provision };
