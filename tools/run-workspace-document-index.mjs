#!/usr/bin/env node
// Read-only, viewer-scoped discovery. Never copy protected registry into the document hub.
import * as n from "./workspace-native.mjs";
import {documentReference} from "./workspace-document-policy.mjs";
const check=(v,m)=>{if(!v)throw Error(m)};
try{
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use the authenticated viewer CLI");
 const [org,orgId,...rest]=process.argv.slice(2);check(!rest.length&&/^[a-z0-9][a-z0-9-]{0,38}$/i.test(org??"")&&/^[1-9][0-9]*$/.test(orgId??""),"Usage: node core/tools/run-workspace-document-index.mjs ORGANIZATION ORG_ID");
 const owner=n.api("orgs/"+org);check(String(owner.id)===orgId&&owner.login.toLowerCase()===org.toLowerCase(),"Organization identity mismatch");
 const repos=n.inventory(org).filter(r=>r.private===true&&!r.archived&&!r.fork&&String(r.owner?.id)===orgId&&r.permissions?.pull===true&&!["aio-workspace-config","aio-workspace-ai-assistant","document-center"].includes(r.name));
 const references=[];let unreadable=0;
 for(const r of repos){
  try{
   const live=n.api("repos/"+org+"/"+r.name);check(String(live.id)===String(r.id)&&String(live.owner?.id)===orgId&&live.private===true&&live.permissions?.pull===true,"Repository scope changed");
   const head=n.branchCommit(live.full_name,live),tree=n.treeMap(live.full_name,head.tree.sha);
   for(const p of tree.keys())if(/^docs\/catalog\/[a-z0-9-]+\.json$/.test(p))references.push(documentReference(org,live.name,head.sha,n.readBoundJson(live.full_name,p,head.sha),p));
  }catch{unreadable++}
 }
 console.log(JSON.stringify({mode:"VIEWER_SCOPED_DOCUMENT_DISCOVERY",organization:org,organizationId:orgId,complete:unreadable===0,unreadableRepositories:unreadable,references},null,2));
}catch(e){console.error("STOPPED: "+e.message);process.exitCode=1}
