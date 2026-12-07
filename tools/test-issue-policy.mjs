import { readFileSync } from "node:fs";
import { ensure, slug, validateTransition } from "./issue-policy.mjs";
const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
function runPolicyTests(master,blueprint,policy){
 const results=[];const clone=x=>JSON.parse(JSON.stringify(x));
 const x={organizationId:"example-org-id",repositoryId:"example-repo-id",repositoryRole:"software",workflowKey:"software",issue:{id:"example-issue-id",organizationId:"example-org-id",repositoryId:"example-repo-id",state:"open",labels:["workflow:software","stage:code-review","type:bug","product:sample","unrelated"]},target:"Testing",evidence:[]};
 function test(name,fn){try{fn();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}}
 function reject(v,part){let e;try{validateTransition(master,blueprint,policy,v)}catch(err){e=String(err)}ensure(e&&e.includes(part),"Expected "+part+"; got "+e)}
 function support(from,target,evidence=[]){const v=clone(x);v.workflowKey="support";v.repositoryRole="customer-support";v.issue.labels=["workflow:support","stage:"+slug(from),"type:support-ticket"];v.target=target;v.evidence=evidence;return v}
 test("Valid transition preserves unrelated labels",()=>{const p=validateTransition(master,blueprint,policy,x);ensure(p.labels.includes("unrelated")&&p.labels.includes("stage:testing")&&!p.labels.includes("stage:code-review")&&!p.canApply,"Bad transition")});
 test("Invalid stage jump rejected",()=>{const v=clone(x);v.target="Done";reject(v,"Transition not allowed")});
 test("Wrong company rejected",()=>{const v=clone(x);v.organizationId="other";reject(v,"Scope mismatch")});
 test("Wrong repository rejected",()=>{const v=clone(x);v.repositoryId="other";reject(v,"Scope mismatch")});
 test("Duplicate stage rejected",()=>{const v=clone(x);v.issue.labels.push("stage:testing");reject(v,"Ambiguous")});
 test("Wrong workflow role rejected",()=>{const v=clone(x);v.repositoryRole="hardware";reject(v,"Workflow not allowed")});
 test("Terminal evidence mandatory",()=>{const v=clone(x);v.issue.labels[1]="stage:testing";v.target="Done";reject(v,"Missing completion")});
 test("Terminal closes issue only with evidence",()=>{const v=clone(x);v.issue.labels[1]="stage:testing";v.target="Done";v.evidence=["review-and-tests"];ensure(validateTransition(master,blueprint,policy,v).state==="closed","Not closed")});
 test("Reopen requires reason",()=>{const v=clone(x);v.issue.labels[1]="stage:done";v.issue.state="closed";v.target="In Progress";reject(v,"Reopen reason")});
 test("State drift rejected",()=>{const v=clone(x);v.issue.state="closed";reject(v,"state drift")});
 test("Support resolved stays open",()=>{const p=validateTransition(master,blueprint,policy,support("In Progress","Resolved",["resolution-evidence"]));ensure(p.state==="open","Premature close")});
 test("Support escalation requires sanitized link evidence",()=>reject(support("In Progress","Waiting for Engineering"),"Missing conditional"));
 test("Support close requires confirmation and resolution",()=>reject(support("Resolved","Closed",["customer-confirmation"]),"Missing resolution"));
 test("Support close after confirmation",()=>ensure(validateTransition(master,blueprint,policy,support("Resolved","Closed",["customer-confirmation","resolution-evidence"])).state==="closed","Not closed"));
 test("Wrong support type rejected",()=>{const v=support("In Progress","Resolved",["resolution-evidence"]);v.issue.labels[2]="type:bug";reject(v,"Type not permitted")});
 test("Same stage is no change",()=>{const v=clone(x);v.target="Code Review";ensure(validateTransition(master,blueprint,policy,v).decision==="NO_CHANGE","Unexpected update")});
 test("Manufacturing rework returns to quality control",()=>{const v=clone(x);v.repositoryRole="manufacturing";v.workflowKey="manufacturing";v.issue.labels=["workflow:manufacturing","stage:rework","type:bug"];v.target="Quality Control";ensure(validateTransition(master,blueprint,policy,v).decision==="PROPOSE_TRANSITION","Rework invalid")});
 return results;
}
const results = runPolicyTests(read("../config/workspace-template.json"), read("../config/company-blueprint.json"), read("../config/business-rules.json"));
console.log(JSON.stringify(results,null,2));
if(results.some(x=>!x.pass))process.exitCode=1;
