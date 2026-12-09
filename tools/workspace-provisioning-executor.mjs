// Fixed forward-only native provisioning orchestration. All I/O is injected.
const check=(v,m)=>{if(!v)throw Error(m)};
export async function executeWorkspacePlan(plan,registry,adapter){
 check(plan?.mode==="PLAN_ONLY"&&plan.canApply===false&&registry.schemaVersion===2,"Reviewed generation 2 plan required");
 const next=structuredClone(registry),projects=plan.projects??[{project:plan.project,repository:plan.repository}],receipts=[];
 check(projects.length>0&&projects.every(x=>x.project?.key&&x.repository?.key),"Empty or invalid plan");
 const report=async(event,data)=>{receipts.push({event,data});await adapter.receipt(event,data)};
 for(const x of projects){
  await adapter.guard();
  const r=x.repository;let bound=Object.hasOwn(next.repositories,r.key)?next.repositories[r.key]:null;
  if(bound){
   check(r.decision==="VERIFY_AND_REUSE"||r.decision==="REUSE_PLANNED","Unexpected existing repository");
   await adapter.verifyRepository(bound,r);
  }else{
   check(r.decision==="CREATE_PRIVATE","Missing planned repository");
   bound=await adapter.createRepository(r);check(bound?.id&&bound.nodeId&&bound.name===r.name,"Missing repository receipt");
   await report("REPOSITORY_CREATED",bound);
   await adapter.verifyRepository(bound,r);
   next.repositories[r.key]={...r,...bound};
  }
  await adapter.guard();
  await adapter.configureRepository(next.repositories[r.key],x,plan.product??null);
  check(!Object.hasOwn(next.projects,x.project.key),"Project key already exists");
  const p=await adapter.createProject(x.project);check(p?.id&&p.title===x.project.title,"Missing Project receipt");
  await report("PROJECT_CREATED",p);
  const verified=await adapter.configureProject(p,x.project,next,plan.product??null);
  check(verified?.id===p.id&&verified.repositoryNodeIds?.includes(next.repositories[r.key].nodeId),"Project binding not verified");
  next.projects[x.project.key]={...x.project,...verified};
  await report("PROJECT_VERIFIED",next.projects[x.project.key]);
 }
 if(plan.product){check(!Object.hasOwn(next.products,plan.product.key),"Product key already exists");next.products[plan.product.key]={...plan.product,status:"active"}}
 else if(plan.project.productKey){const p=next.products[plan.project.productKey];check(p,"Missing existing product");p.projectKeys=[...new Set([...p.projectKeys,plan.project.key])];p.repositoryKeys=[...new Set([...p.repositoryKeys,...plan.project.repositoryKeys])]}
 await adapter.guard();const commit=await adapter.persist(next);check(typeof commit==="string"&&/^[a-f0-9]{40}$/.test(commit),"Registry commit not verified");
 await report("REGISTRY_VERIFIED",{commit});return {status:"VERIFIED",registry:next,commit,receipts};
}
