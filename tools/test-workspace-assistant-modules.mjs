import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {moduleCatalog,runtimeSettings,moduleEnabled} from "./workspace-runtime-settings.mjs";
import {bundlePath} from "../installer/configuration-bootstrap.mjs";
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
assert.deepEqual(bundlePath("config/workspace-modules.json"),["config","core/config/workspace-modules.json"]);
assert.deepEqual(bundlePath("docs/modular-assistant.md"),["config","core/docs/modular-assistant.md"]);
console.log("All 16 module skills, bundle mappings, opt-in and permission boundaries verified.");
