#!/usr/bin/env node
// Owner-controlled document center and explicit public help publication. Never expose private source.
import * as n from "./workspace-native.mjs";
import {verifyInstallationBinding,ownerPilotLock,verifiedVariablePages,verifyPilotIsolation} from "./workspace-owner-pilot.mjs";
import {docRegistry,privateCenter,publicCenter,internalReadme,internalCatalog,publicGuideSpec,publicResourceSpec,renderPublicHub} from "./workspace-document-policy.mjs";
import {createHash,randomUUID} from "node:crypto";
import {mkdirSync,appendFileSync} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";
import {createInterface} from "node:readline/promises";
import {stdin,stdout} from "node:process";
const check=(v,m)=>{if(!v)throw Error(m)},pretty=x=>JSON.stringify(x,null,2)+"\n",same=(a,b)=>String(a).toLowerCase()===String(b).toLowerCase();
async function main(){
 for(const k of ["GH_TOKEN","GITHUB_TOKEN","GH_ENTERPRISE_TOKEN","GHE_TOKEN","GH_DEBUG"])check(!process.env[k],"Use authenticated owner CLI");
 const args=process.argv.slice(2),apply=args.at(-1)==="--apply";if(apply)args.pop();
 const [org,orgId,configId,action,...rest]=args;
 check(/^[a-z0-9][a-z0-9-]{0,38}$/i.test(org??"")&&[orgId,configId].every(x=>/^[1-9][0-9]*$/.test(x??""))&&(action==="internal"&&rest.length===0||action==="prepare-public"&&rest.length===2||action==="publish-public"&&rest.length===1||action==="prepare-resource"&&rest.length===1||action==="publish-resource"&&rest.length===1),"Usage: node core/tools/run-workspace-document-center.mjs ORGANIZATION ORG_ID CONFIG_ID internal | prepare-public PRODUCT_KEY PUBLIC_TITLE | publish-public PRODUCT_KEY | prepare-resource PUBLIC_TITLE | publish-resource PUBLIC_TITLE [--apply]");
 const {actor}=n.verifyOwner(org,orgId),actorId=String(actor.id),target=org+"/aio-workspace-config",cfg=n.api("repos/"+target),scope={organization:org,organizationId:orgId};
 n.verifyPrivateRepo(cfg,scope,"aio-workspace-config",{id:configId});n.ownerOnlyRepository(target,actorId);
 const head=n.branchCommit(target,cfg),get=p=>n.readBoundJson(target,p,head.sha),registry=get("registry/resources.json"),installed=get("installed-version.json"),assistant=n.api("repos/"+org+"/aio-workspace-ai-assistant");
 n.verifyPrivateRepo(assistant,scope,"aio-workspace-ai-assistant",registry.systemRepositories.assistant);
 const ah=n.branchCommit(assistant.full_name,assistant),av=n.readBoundJson(assistant.full_name,"installed-version.json",ah.sha);
 verifyInstallationBinding({organization:org,organizationId:orgId,configId,config:cfg,assistant,registry,installed,av});
 const d=structuredClone(docRegistry(registry));check(d.schemaVersion===1&&d.publicGuides&&typeof d.publicGuides==="object"&&!Array.isArray(d.publicGuides),"Invalid documentation registry");
 const verify=(bound,isPublic)=>{const r=n.api("repos/"+org+"/"+bound.name);check(String(r.id)===bound.id&&r.node_id===bound.nodeId&&String(r.owner?.id)===orgId&&r.name===bound.name&&r.private===!isPublic&&r.visibility===(isPublic?"public":"private")&&!r.archived&&!r.fork&&r.permissions?.admin===true,"Document repository identity/visibility mismatch");return r};
 const absent=name=>check(!n.inventory(org).some(r=>same(r.name,name)),"Unregistered repository name collision; no adoption: "+name);
 const preparing=["prepare-public","prepare-resource"].includes(action),publishing=["publish-public","publish-resource"].includes(action);
 const spec=action==="prepare-public"?publicGuideSpec(registry,...rest):action==="prepare-resource"?publicResourceSpec(rest[0]):null;
 const guideKey=action==="publish-resource"?publicResourceSpec(rest[0]).productKey:rest[0];
 if(action==="internal"){check(!d.internal,"Internal Document Center already registered");absent(privateCenter)}
 if(preparing){
  check(!Object.hasOwn(d.publicGuides,spec.productKey),"Public guide already registered");
  check(!Object.values(d.publicGuides).some(g=>same(g.name,spec.name)),"Public guide name collision");
  if(d.publicHub)verify(d.publicHub,true);else absent(publicCenter);
  absent(spec.name);
 }
 let guide,wikiHash;
 const readWiki=async g=>{const res=await fetch("https://raw.githubusercontent.com/wiki/"+org+"/"+g.name+"/Home.md",{redirect:"error",signal:AbortSignal.timeout(20000)});check(res.ok,"Public Wiki Home missing or unreadable; initialize and review it in GitHub UI first");const body=await res.text();check(body.trim().length>0&&body.length<=1000000,"Invalid public Wiki Home");return createHash("sha256").update(body).digest("hex")};
 if(publishing){
  guide=d.publicGuides[guideKey];check(guide?.status==="prepared"&&d.publicHub,"Prepared public guide required");check(verify(guide,true).has_wiki===true,"Wiki must be enabled");verify(d.publicHub,true);
  // Anonymous raw Wiki Home read proves a published Home file exists; no credentials sent.
  wikiHash=await readWiki(guide);
 }
 const review={organization:org,organizationId:orgId,configId,head:head.sha,action,publicSpec:spec??(guide?{name:guide.name,publicTitle:guide.publicTitle,wikiHomeSha256:wikiHash}:null),notice:action==="internal"?"Private company knowledge only":"Public visibility is permanent disclosure risk; no private content copied. Verify Wiki edit restriction and review all public content."};
 const digest=createHash("sha256").update(pretty(review)).digest("hex");console.log(pretty(review));console.log("DOCUMENT PLAN DIGEST: "+digest);if(!apply)return;
 check(stdin.isTTY,"Interactive owner approval required");const rl=createInterface({input:stdin,output:stdout});try{check((await rl.question("Type "+(action==="internal"?"APPLY ":"PUBLISH ")+digest+" (required exact confirmation; Enter alone cancels): ")).trim()===(action==="internal"?"APPLY ":"PUBLISH ")+digest,"Confirmation mismatch")}finally{rl.close()}
 const dir=join(homedir(),"aio-workspace-receipts");mkdirSync(dir,{recursive:true,mode:0o700});const journal=join(dir,"documents-"+randomUUID()+".jsonl"),receipt=(event,data)=>{appendFileSync(journal,JSON.stringify({event,data})+"\n",{mode:0o600});console.log(event+" "+JSON.stringify(data))};receipt("DOCUMENT_PLAN",review);
 const lock="repos/"+target+"/git/ref/tags/"+ownerPilotLock;let locked=false;
 const vars=r=>verifiedVariablePages(JSON.parse(n.gh(["api","--hostname","github.com","--method","GET","--paginate","--slurp","repos/"+r+"/actions/variables?per_page=100"])));
 const guard=()=>{n.verifyOwner(org,orgId,actorId);n.ownerOnlyRepository(target,actorId);check(n.branchCommit(target,cfg).sha===head.sha&&n.branchCommit(assistant.full_name,assistant).sha===ah.sha,"System changed; stop");verifyPilotIsolation(vars(target),vars(assistant.full_name),new Set(n.treeMap(target,head.tree.sha).keys()));if(locked)check(n.api(lock).object.sha===head.sha,"Document lock changed")};
 guard();const l=n.api("repos/"+target+"/git/refs","POST",{ref:"refs/tags/"+ownerPilotLock,sha:head.sha});check(l.object.sha===head.sha&&l.ref==="refs/tags/"+ownerPilotLock,"Document lock not verified");locked=true;receipt("LOCK_ACQUIRED",{sha:head.sha});
 const create=(name,isPublic,wiki)=>{guard();absent(name);const r=n.api("orgs/"+org+"/repos","POST",{name,private:!isPublic,auto_init:true,has_issues:false,has_wiki:wiki,description:isPublic?"Public product help and documentation":"Internal company documentation"});const bound={id:String(r.id),nodeId:r.node_id,name};receipt("DOCUMENT_REPOSITORY_CREATED",bound);const live=verify(bound,isPublic);check(live.has_wiki===wiki,"Wiki setting mismatch");return {bound,live}};
 const write=(bound,isPublic,content,assets=new Map(),previous=null)=>{guard();const r=verify(bound,isPublic);const parent=n.branchCommit(r.full_name,r),tree=n.treeMap(r.full_name,parent.tree.sha);if(previous!==null)check(tree.get("README.md")===n.blobSha(previous),"Existing public index changed; reconcile before publishing");else check([...tree.keys()].every(p=>p==="README.md"),"New document repository changed; stop");const map=new Map(assets);map.set("README.md",content);return n.commitFiles(r.full_name,r,parent,map,"Publish reviewed document navigation",true)};
 if(action==="internal"){
  const {bound}=create(privateCenter,false,false);write(bound,false,internalReadme,new Map([["company/README.md","# Company knowledge\n"],["policies/README.md","# Policies\n"],["procedures/README.md","# Procedures\n"],["knowledge-base/README.md","# Knowledge base\n"],["catalog/README.md",internalCatalog]]));d.internal=bound;
 }else if(preparing){
  if(!d.publicHub){const {bound}=create(publicCenter,true,false);write(bound,true,renderPublicHub(org,{}));d.publicHub=bound}
  const {bound}=create(spec.name,true,true);write(bound,true,"# Public product help\n\nApproved user guides are published in the [Wiki](https://github.com/"+org+"/"+bound.name+"/wiki).\n");
  d.publicGuides[spec.productKey]={...bound,publicTitle:spec.publicTitle,status:"prepared"};
 }else{
  // The human confirmation covers the public Wiki content and edit restrictions. Only the approved URL/title is projected.
  check(await readWiki(guide)===wikiHash,"Public Wiki Home changed after approval");check(verify(guide,true).has_wiki===true,"Wiki setting changed");const previous=renderPublicHub(org,d.publicGuides);d.publicGuides[guideKey]={...guide,status:"published",wikiHomeSha256:wikiHash};write(d.publicHub,true,renderPublicHub(org,d.publicGuides),new Map(),previous);
 }
 guard();const next={...registry,documentation:d};const commit=n.commitFiles(target,cfg,head,new Map([["registry/resources.json",pretty(next)]]),"Register verified document center resources");
 check(JSON.stringify(n.readBoundJson(target,"registry/resources.json",commit))===JSON.stringify(next),"Document registry readback mismatch");
 n.verifyOwner(org,orgId,actorId);check(n.branchCommit(target,cfg).sha===commit&&n.api(lock).object.sha===head.sha,"Retain lock for reconciliation");n.api("repos/"+target+"/git/refs/tags/"+ownerPilotLock,"DELETE");receipt("DOCUMENT_CENTER_VERIFIED",{commit,action,documentation:d});
}
main().catch(e=>{console.error("STOPPED: "+e.message+". Preserve journal and any created resources; reconcile before retry.");process.exitCode=1});
