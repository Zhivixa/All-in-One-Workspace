// Shared execution gate. No credential or external service persistence.
// The same function is embedded in standalone repository audit workflows.
export async function workflowExecutionGuard({env=process.env,fetcher=fetch,now=()=>Date.now(),mode="start",supersede=false,queueMinutes=5,executionMinutes=10}={}){
 const require=(ok,msg)=>{if(!ok)throw Error("Execution guard: "+msg)};
 const positive=x=>/^[1-9][0-9]*$/.test(String(x??""));
 const stamp=x=>typeof x==="string"?Date.parse(x):NaN;
 const repo=env.GITHUB_REPOSITORY,runId=env.GITHUB_RUN_ID,attempt=env.GITHUB_RUN_ATTEMPT,token=env.AIO_GUARD_TOKEN;
 require(env.GITHUB_ACTIONS==="true"&&/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(repo??"")&&positive(runId)&&positive(attempt)&&/^[a-f0-9]{40}$/.test(env.GITHUB_SHA??"")&&env.GITHUB_REF?.startsWith("refs/heads/")&&token,"missing trusted run identity or read-only Actions credential");
 require(["start","write"].includes(mode)&&Number.isInteger(queueMinutes)&&queueMinutes>=1&&queueMinutes<=60&&Number.isInteger(executionMinutes)&&executionMinutes>=1&&executionMinutes<=60,"invalid policy");
 const get=async path=>{
  const r=await fetcher("https://api.github.com/repos/"+repo+path,{headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},redirect:"error",signal:AbortSignal.timeout(15000)});
  require(r.status===200,"run metadata unavailable (HTTP "+r.status+")");return await r.json();
 };
 const run=await get("/actions/runs/"+runId),created=stamp(run.created_at),clock=now();
 require(String(run.id)===runId&&String(run.run_attempt)===attempt&&run.head_sha===env.GITHUB_SHA&&run.head_branch===env.GITHUB_REF.slice(11)&&run.repository?.full_name?.toLowerCase()===repo.toLowerCase()&&positive(run.workflow_id)&&positive(run.run_number)&&Number.isFinite(created)&&created<=clock+30000,"run identity or creation timestamp mismatch");
 const stop=reason=>({allowed:false,reason,runId});
 if(attempt!=="1")return stop("REPLAY_REQUIRES_FRESH_DISPATCH");
 if(run.status==="completed"||run.conclusion!==null&&run.conclusion!==undefined)return stop("TERMINAL_RUN");
 let deadline;
 if(mode==="start"){
  if(clock-created>=queueMinutes*60000)return stop("QUEUE_EXPIRED");
  deadline=clock+executionMinutes*60000;
 }else{
  deadline=Number(env.AIO_EXECUTION_DEADLINE);
  require(Number.isSafeInteger(deadline)&&deadline>created&&deadline<=created+(queueMinutes+executionMinutes)*60000+30000,"missing or invalid execution deadline");
  if(clock>=deadline)return stop("EXECUTION_EXPIRED");
 }
 // Sync reconciles the entire same grant scope on the default branch. A newer
 // same-revision run supersedes it. Never use this rule for unrelated audit inputs
 // or provisioning modes/digests, which the run listing does not expose.
 if(supersede){
  const branch=encodeURIComponent(run.head_branch);
  const list=await get("/actions/workflows/"+run.workflow_id+"/runs?branch="+branch+"&head_sha="+env.GITHUB_SHA+"&per_page=100");
  require(Array.isArray(list.workflow_runs)&&list.workflow_runs.length>0&&list.workflow_runs.some(x=>String(x.id)===runId),"current run absent from workflow inventory");
  require(list.workflow_runs.every(x=>String(x.workflow_id)===String(run.workflow_id)&&x.head_branch===run.head_branch&&x.head_sha===env.GITHUB_SHA&&positive(x.run_number)),"inconsistent workflow inventory");
  if(list.workflow_runs.some(x=>Number(x.run_number)>Number(run.run_number)))return stop("SUPERSEDED");
 }
 if(mode==="write"){
  // Revalidate the immutable source immediately before a mutation.
  const head=await get("/git/ref/heads/"+encodeURIComponent(run.head_branch));
  require(head.object?.sha===env.GITHUB_SHA,"trusted source revision changed");
 }
 if(now()>=deadline)return stop("EXECUTION_EXPIRED");
 return {allowed:true,reason:"AUTHORIZED",runId,deadline};
}
export async function requireWorkflowWrite(options={}){
 const result=await workflowExecutionGuard({...options,mode:"write"});
 if(!result.allowed)throw Error("Execution guard: "+result.reason);
 return result;
}
