import {validateExecution,validateInstallation} from "./provisioning-context.mjs";
function runContextTests(){
 const m={organization:{login:"example-company",id:"123"},executionRepository:{name:"company-config",id:"456"},repositories:[{role:"software"}]};
 const event={repository:{name:"company-config",id:456,private:true,default_branch:"main",owner:{type:"Organization",login:"example-company",id:123}},inputs:{mode:"apply",confirm_organization:"example-company",approved_digest:"a".repeat(64)}};
 const env={GITHUB_EVENT_NAME:"workflow_dispatch",GITHUB_ACTIONS:"true",GITHUB_REPOSITORY:"example-company/company-config",GITHUB_REPOSITORY_ID:"456",GITHUB_REF:"refs/heads/main",GITHUB_SHA:"b".repeat(40),PROVISION_MODE:"apply",GITHUB_ACTOR:"admin",TRIGGERING_ACTOR:"admin",COMPANY_PROVISION_ADMIN:"admin",COMPANY_PROVISION_APP_ID:"789"};
 const install={id:99,app_id:789,target_type:"Organization",target_id:123,account:{type:"Organization",login:"example-company",id:123},repository_selection:"all",suspended_at:null,permissions:{administration:"write"}};
 const clone=x=>JSON.parse(JSON.stringify(x));const results=[];
 function test(name,change,expectReject,kind="execution"){
  let a=clone(m),b=clone(event),c=clone(env),d=clone(install);change(a,b,c,d);
  let rejected=false;try{if(kind==="installation")validateInstallation(d,a,c.COMPANY_PROVISION_APP_ID);else validateExecution(a,b,c)}catch{rejected=true}
  results.push({name,pass:rejected===expectReject});
 }
 test("approved manual apply",()=>{},false);
 test("offline plan without App variables",(a,b,c)=>{b.inputs.mode=c.PROVISION_MODE="plan";delete c.COMPANY_PROVISION_APP_ID;delete c.COMPANY_PROVISION_ADMIN},false);
 test("reject wrong org ID",(a)=>a.organization.id="999",true);
 test("reject public execution host",(a,b)=>b.repository.private=false,true);
 test("reject wrong execution repository",(a,b)=>b.repository.id=999,true);
 test("reject feature branch",(a,b,c)=>c.GITHUB_REF="refs/heads/dev",true);
 test("reject nonmanual event",(a,b,c)=>c.GITHUB_EVENT_NAME="issues",true);
 test("reject unauthorized actor",(a,b,c)=>c.GITHUB_ACTOR="staff",true);
 test("reject unauthorized rerun",(a,b,c)=>c.TRIGGERING_ACTOR="staff",true);
 test("reject wrong confirmation",(a,b)=>b.inputs.confirm_organization="other",true);
 test("reject missing review digest",(a,b)=>b.inputs.approved_digest="",true);
 test("reject duplicate bootstrap role",a=>a.repositories.push({role:"company-config"}),true);
 test("accept scoped installation",()=>{},false,"installation");
 test("reject wrong installation account",(a,b,c,d)=>d.account.id=999,true,"installation");
 test("reject selected-only installation",(a,b,c,d)=>d.repository_selection="selected",true,"installation");
 test("reject suspended installation",(a,b,c,d)=>d.suspended_at="now",true,"installation");
 return results;
}
const results=runContextTests();
console.log(JSON.stringify(results,null,2));
if(results.some(x=>!x.pass))process.exitCode=1;
