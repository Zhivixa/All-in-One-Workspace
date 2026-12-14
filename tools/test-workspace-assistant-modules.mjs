import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {validateModuleCatalog,runtimeSettings as runtimeRaw,moduleEnabled as enabledRaw} from "./workspace-runtime-settings.mjs";
import {bundlePath} from "../installer/configuration-bootstrap.mjs";
const moduleCatalog=validateModuleCatalog(JSON.parse(readFileSync(new URL("../config/workspace-modules.json",import.meta.url),"utf8"))),runtimeSettings=x=>runtimeRaw(x,moduleCatalog),moduleEnabled=(x,id)=>enabledRaw(x,id,moduleCatalog);
const root="../plugins/aio-workspace-assistant/",read=p=>readFileSync(new URL(root+p,import.meta.url),"utf8");
assert.equal(JSON.parse(read("plugin.json")).version,"0.3.0");
const all=[...moduleCatalog.core,...moduleCatalog.optional];
assert.equal(all.length,16);assert.equal(new Set(all.map(m=>m.id)).size,16);
for(const m of all){
 const path="skills/"+m.id+"/SKILL.md",content=read(path);
 assert.ok(content.includes("name: "+m.id)&&content.includes("module gate for `"+m.id+"`")&&content.includes("native permissions"),m.id);
 assert.deepEqual(bundlePath("plugins/aio-workspace-assistant/"+path),["assistant","core/"+path]);
}
for(const path of ["skills/operation-routing/SKILL.md","skills/engineering-delivery/SKILL.md","references/operating-contract.md"])assert.ok(/module/i.test(read(path)));
for(const m of moduleCatalog.optional)assert.equal(moduleEnabled(runtimeSettings(),m.id),false);
assert.equal(moduleEnabled(runtimeSettings({modules:["hardware-engineering","it-management","infrastructure-management"]}),"hardware-engineering"),true);
assert.deepEqual(bundlePath("config/workspace-modules.json"),["both","core/config/workspace-modules.json"]);
assert.deepEqual(bundlePath("docs/modular-assistant.md"),["config","core/docs/modular-assistant.md"]);
console.log("All 16 module skills, bundle mappings, opt-in and permission boundaries verified.");

const index=JSON.parse(read("references/skill-index.json"));
assert.deepEqual(Object.keys(index.modules).sort(),all.map(m=>m.id).sort());
const assigned=new Set();
for(const m of all){const skills=index.modules[m.id];assert.ok(skills.includes(m.id));for(const id of skills){assigned.add(id);assert.ok(read("skills/"+id+"/SKILL.md").includes("name: "+id));}}
for(const id of index.compatibilityRouters)assigned.add(id);
for(const dir of readdirSync(new URL(root+"skills/",import.meta.url),{withFileTypes:true}))if(dir.isDirectory())assert.ok(assigned.has(dir.name),"Unrouted skill "+dir.name);
for(const id of ["source-control","testing-verification","dependency-maintenance","change-management","incident-management","requirements-traceability"]){const s=read("skills/"+id+"/SKILL.md");assert.ok(s.includes("native permissions")&&s.includes("domain gate")||s.includes("domain execution")&&s.includes("native permissions"),id);}
console.log("Complete module-to-skill index verified; no unrouted skill directories.");

for(const name of ["quick-start.md","administrator-installation.md","user-guideline.md","installer-release-candidate.md"])assert.deepEqual(bundlePath("docs/"+name),["config","core/docs/"+name]);

const stackProfiles=["index.md","dotnet.md","python.md","javascript-typescript.md","nodejs.md","react-nextjs.md","other-stacks.md"];
for(const file of stackProfiles){
 const rel="references/software-profiles/"+file;
 const content=read(rel);
 assert.ok(content.trim().length>200,"Empty stack profile "+file);
 assert.deepEqual(bundlePath("plugins/aio-workspace-assistant/"+rel),["assistant","core/"+rel]);
}
assert.equal(assigned.size,44,"Expected exactly 44 routed skill files");
assert.ok(read("references/software-profiles/index.md").includes("not a global language default"));
for(const id of ["coding-standards","configuration-environment-management","database-design-guidelines","legacy-dotnet-framework-maintenance","logging-error-handling","performance-scalability","application-security"]){
 assert.ok(index.modules["software-engineering"].includes(id),"Unmapped specialist "+id);
 const content=read("skills/"+id+"/SKILL.md");
 assert.ok(content.includes("native permissions")&&content.includes("enabled domain"),"Missing specialist gate "+id);
}
console.log("Stack-neutral engineering skills, profile bundle paths, and authorization guidance verified.");

assert.deepEqual(bundlePath("plugins/aio-workspace-loader/skills/repository-loader/SKILL.md"),["assistant","core/bootstrap-plugin/skills/repository-loader/SKILL.md"]);
assert.deepEqual(bundlePath("tools/workspace-assistant-distribution.mjs"),["both","core/tools/workspace-assistant-distribution.mjs"]);
assert.deepEqual(bundlePath("tools/run-workspace-assistant-publish.mjs"),["config","core/tools/run-workspace-assistant-publish.mjs"]);

// ORAX additive extension: no new module or loader identity.
for(const id of ["project-context-management","project-continuity-management","project-planning-reconciliation","project-decision-management"]){assert.ok(index.modules["project-management"].includes(id));assert.ok(read("skills/"+id+"/SKILL.md").includes("native permissions"));}
for(const file of ["project-context.schema.json","project-checkpoint.schema.json"]){const s=JSON.parse(read("references/"+file));assert.equal(s.properties.schemaVersion.const,1);assert.equal(s.additionalProperties,false);assert.ok(s.required.includes("projectId"));assert.deepEqual(bundlePath("plugins/aio-workspace-assistant/references/"+file),["assistant","core/references/"+file]);}
const corePlugin=JSON.parse(read("plugin.json")),loaderPlugin=JSON.parse(readFileSync(new URL("../plugins/aio-workspace-loader/plugin.json",import.meta.url),"utf8"));
for(const manifest of [corePlugin,loaderPlugin]){assert.equal(manifest.name,"master-company-assistant");assert.equal(manifest.extensions["com.openai"].interface.displayName,"ORAX");assert.ok(!manifest.mcpServers);}
console.log("ORAX continuity routing, schema assets and stable package identity verified.");

// Portable continuity retains the existing registered schema and permission gates.
const continuity=read("references/project-continuity.md");
for(const term of ["AGENTS.md","CHANGELOG.md",".ai/CONTEXT.md",".ai/CHECKPOINT.md","PROJECT_MEMORY.md",".ai/projects/<registered-project-key>/","no second canonical record"])assert.ok(continuity.includes(term),term);
assert.ok(read("skills/project-context-management/SKILL.md").includes("standalone bypass"));
assert.ok(read("references/acceptance-guide.md").includes("Standalone repository without Workspace"));
console.log("Unified continuity guidance and compatibility boundaries verified.");
