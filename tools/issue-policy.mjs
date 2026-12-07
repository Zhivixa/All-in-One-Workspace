function ensure(ok,message){if(!ok)throw Error(message)}

function slug(s){return String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}

function validateTransition(master,blueprint,policy,input){
 ensure(policy.compatibleTemplateVersion===master.templateVersion&&blueprint.templateVersion===master.templateVersion,"Version mismatch");
 const {issue,target,organizationId,repositoryId,repositoryRole,workflowKey,evidence=[],reason=""}=input;
 ensure(issue&&typeof issue.id==="string"&&issue.id&&typeof organizationId==="string"&&organizationId&&typeof repositoryId==="string"&&repositoryId,"Missing identity");
 ensure(issue.organizationId===organizationId&&issue.repositoryId===repositoryId,"Scope mismatch");
 const role=blueprint.repositoryRoles.find(r=>r.key===repositoryRole);
 const workflow=master.workflows.find(w=>w.key===workflowKey);
 ensure(role&&workflow&&role.workflows.includes(workflowKey),"Workflow not allowed for repository role");
 ensure(Array.isArray(issue.labels)&&issue.labels.every(s=>typeof s==="string")&&new Set(issue.labels).size===issue.labels.length,"Invalid labels");
 const wf=issue.labels.filter(s=>s.startsWith("workflow:")),st=issue.labels.filter(s=>s.startsWith("stage:")),ty=issue.labels.filter(s=>s.startsWith("type:")),pr=issue.labels.filter(s=>s.startsWith("product:"));
 ensure(wf.length===1&&wf[0]==="workflow:"+workflowKey&&st.length===1&&ty.length===1&&pr.length<=1,"Ambiguous canonical classification");
 ensure((policy.roleAllowedTypes[repositoryRole]||[]).some(t=>ty[0]==="type:"+slug(t)),"Type not permitted");
 const from=workflow.stages.find(s=>st[0]==="stage:"+slug(s));
 ensure(from&&workflow.stages.includes(target),"Unknown stage");
 ensure(issue.state===(from===workflow.terminal?"closed":"open"),"Native issue state drift requires review");
 ensure(Array.isArray(evidence)&&evidence.every(s=>typeof s==="string"),"Invalid evidence");
 if(from===target)return {decision:"NO_CHANGE",issueId:issue.id,from,target,labels:[...issue.labels],state:issue.state,requiresLiveAuthorization:true};
 ensure(workflow.transitions[from].includes(target),"Transition not allowed");
 const rules=policy.workflowRules[workflowKey];
 if(target===workflow.terminal)ensure(evidence.includes(rules.terminalEvidence),"Missing completion evidence");
 if(rules.conditional[target])ensure(evidence.includes(rules.conditional[target]),"Missing conditional evidence");
 if(workflowKey==="support"&&target==="Closed")ensure(evidence.includes("resolution-evidence"),"Missing resolution evidence");
 if(from===workflow.terminal)ensure(typeof reason==="string"&&reason.trim().length>0,"Reopen reason required");
 return {decision:"PROPOSE_TRANSITION",issueId:issue.id,organizationId,repositoryId,from,target,labels:issue.labels.map(s=>s===st[0]?"stage:"+slug(target):s),state:target===workflow.terminal?"closed":"open",requiresLiveAuthorization:true,requiresEvidenceVerification:true,canApply:false};
}

export { ensure, slug, validateTransition };
