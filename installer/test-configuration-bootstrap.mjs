import assert from "node:assert/strict";
import {parseConfigurationArgs,systemInventoryPlan,bundlePath} from "./configuration-bootstrap.mjs";
const args=["--organization","example-sandbox","--organization-id","123"];
assert.equal(parseConfigurationArgs(args).apply,false);assert.equal(parseConfigurationArgs([...args,"--apply"]).apply,true);
for(const flag of ["--deploy","--setup-sync","--reset","--redeploy"])assert.throws(()=>parseConfigurationArgs([...args,flag]),/Unsupported/);
assert.deepEqual(systemInventoryPlan([]).map(x=>x.name),["aio-workspace-config","aio-workspace-ai-assistant"]);
assert.equal(systemInventoryPlan([{name:"unrelated"}]).length,2);
for(const n of ["company-config","aio-workspace-config","aio-workspace-ai-assistant"])assert.throws(()=>systemInventoryPlan([{name:n}]),/No adoption/);
assert.equal(bundlePath("plugins/aio-workspace-assistant/skills/workflow-management/SKILL.md"),null);
assert.equal(bundlePath("plugins/aio-workspace-loader/plugin.json"),null);
assert.equal(bundlePath("examples/company.example.json"),null);
assert.equal(bundlePath(".agents/plugins/marketplace.json"),null);
assert.equal(bundlePath("tools/activate-sandbox-project-sync.mjs"),null);
assert.deepEqual(bundlePath("starter/system/aio-system-update-check.yml"),["both",".github/workflows/aio-system-update-check.yml"]);
assert.deepEqual(bundlePath("tools/workspace-update-plan.mjs"),["both","core/tools/workspace-update-plan.mjs"]);
assert.deepEqual(bundlePath("starter/system/aio-workspace-sync.yml"),["config",".github/workflows/aio-workspace-sync.yml"]);
assert.deepEqual(bundlePath("tools/run-workspace-provisioning.mjs"),["config","core/tools/run-workspace-provisioning.mjs"]);
assert.equal(bundlePath("starter/actions/provision-company-repositories.yml"),null);
assert.deepEqual(bundlePath("starter/system/aio-workspace-request-preview.yml"),["config",".github/workflows/aio-workspace-request-preview.yml"]);
assert.deepEqual(bundlePath("tools/workspace-request-intake.mjs"),["config","core/tools/workspace-request-intake.mjs"]);
assert.deepEqual(bundlePath("tools/run-workspace-request-preview.mjs"),["config","core/tools/run-workspace-request-preview.mjs"]);
assert.deepEqual(bundlePath("starter/system/aio-workspace-provisioning.yml"),["config",".github/workflows/aio-workspace-provisioning.yml"]);
for(const path of ["workspace-gateway-policy.mjs","workspace-gateway-broker.mjs","workspace-gateway-event.mjs","run-workspace-gateway.mjs","run-workspace-gateway-activation.mjs"])assert.deepEqual(bundlePath("tools/"+path),["config","core/tools/"+path]);
for(const path of ["tools/run-workspace-runtime-config.mjs","docs/runtime-configuration.md","starter/ci/dotnet-ci.yml"])assert.deepEqual(bundlePath(path),["config","core/"+path]);
console.log("Configuration bootstrap policy tests passed: two private repositories, no legacy fixture, no adoption, no marketplace.");

assert.deepEqual(bundlePath("tools/workspace-runtime-settings.mjs"),["both","core/tools/workspace-runtime-settings.mjs"]);
assert.deepEqual(bundlePath("config/workspace-modules.json"),["both","core/config/workspace-modules.json"]);

assert.deepEqual(bundlePath("policy/repository-manifest.json"),["assistant","core/references/repository-manifest.json"]);
assert.deepEqual(bundlePath("policy/operating-contract.md"),["assistant","core/references/operating-contract.md"]);
assert.equal(bundlePath("policy/skills/example/SKILL.md"),null);

// Check the complete local source mapping, not just individual fixtures.
import {readdirSync,readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {join,relative,sep} from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url));
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.name===".git"?[]:e.isDirectory()?files(join(dir,e.name)):e.isFile()?[join(dir,e.name)]:[])}
const mapped={config:new Set(),assistant:new Set()};
for(const absolute of files(root)){const path=relative(root,absolute).split(sep).join("/"),dest=bundlePath(path);if(!dest)continue;for(const kind of dest[0]==="both"?["config","assistant"]:[dest[0]]){assert.ok(!mapped[kind].has(dest[1]),"Duplicate destination "+dest[1]);mapped[kind].add(dest[1]);}}
for(const kind of ["config","assistant"]){assert.ok(mapped[kind].has("core/config/workspace-modules.json"));assert.ok(mapped[kind].has(".github/workflows/aio-system-update-check.yml"));assert.ok(![...mapped[kind]].some(p=>p==="core/plugin.json"||p.startsWith("core/skills/")||p.startsWith("core/bootstrap-plugin/")||p==="core/references/skill-index.json"));}
assert.ok(mapped.config.has("core/tools/run-workspace-provisioning.mjs"));assert.ok(mapped.assistant.has("core/references/repository-manifest.json"));assert.ok(mapped.assistant.has("core/references/operating-contract.md"));
const engineText=readFileSync(join(root,"installer/configuration-bootstrap.mjs"),"utf8");
for(const needle of ["GUIDANCE_SOURCE","loadGuidance","Zhivixa/ChatGPT"])assert.ok(!engineText.includes(needle));
console.log("Complete source inventory maps to independent native policy and configuration bundles.");
