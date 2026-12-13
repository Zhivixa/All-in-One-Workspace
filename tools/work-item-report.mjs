// Aggregate only caller-supplied authorized issue snapshots. No API or permission grant.
const check=(v,m)=>{if(!v)throw Error(m)};
export function reportWorkItems(rows,scope){
 check(Array.isArray(rows)&&Array.isArray(scope.repositoryKeys)&&typeof scope.complete==="boolean","Explicit scope and completeness required");
 const allowed=new Set(scope.repositoryKeys),seen=new Map(),counts={open:0,closed:0,invalid:0},byWorkflow=Object.create(null),byStage=Object.create(null),byProduct=Object.create(null);
 check(allowed.size===scope.repositoryKeys.length&&scope.repositoryKeys.every(k=>typeof k==="string"&&k.length>0),"Invalid report scope");
 const add=(obj,k)=>{obj[k]=(obj[k]??0)+1};
 for(const r of rows){
  check(allowed.has(r.repositoryKey),"Unexpected repository in report");
  check(typeof r.id==="string"&&/^[1-9][0-9]*$/.test(r.id),"Missing stable numeric issue identity");
  check(Array.isArray(r.labels)&&r.labels.every(x=>typeof x==="string"),"Invalid issue labels");
  const snapshot=JSON.stringify([r.repositoryKey,r.state,[...r.labels].sort()]);
  if(seen.has(r.id)){check(seen.get(r.id)===snapshot,"Conflicting issue snapshots; refresh before reporting");continue}
  seen.set(r.id,snapshot);
  const g=p=>r.labels.filter(x=>x.startsWith(p+":")).map(x=>x.slice(p.length+1));
  const [w,s,t,p]=["workflow","stage","type","product"].map(g);
  if(!["open","closed"].includes(r.state)||w.length!==1||s.length!==1||t.length!==1||p.length>1||[w[0],s[0],t[0],...p].some(x=>!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x))){counts.invalid++;continue}
  counts[r.state]++;add(byWorkflow,w[0]);add(byStage,w[0]+":"+s[0]);add(byProduct,p[0]??"unassigned");
 }
 return {mode:"AUTHORIZED_SNAPSHOT_AGGREGATE",coverage:scope.complete?"CALLER_DECLARED_COMPLETE":"PARTIAL_OR_UNVERIFIED",repositories:scope.repositoryKeys.length,uniqueIssues:seen.size,counts,byWorkflow,byStage,byProduct,notes:["Numeric GitHub issue ID fallback used because the connector does not expose node IDs.","No titles, descriptions or contact data included. Counts classify labels; they do not certify full business-rule compliance.","Scope and completeness are caller assertions; not authorization proof or a complete native Project report."]};
}
