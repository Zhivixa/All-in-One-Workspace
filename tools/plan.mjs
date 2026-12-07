import { readFileSync } from "node:fs";
import { plan } from "./planner.mjs";
const read = p => JSON.parse(readFileSync(p, "utf8"));
try {
  const [company, inventory, registry] = process.argv.slice(2);
  if (!company || !inventory || !registry) throw new Error("Usage: node tools/plan.mjs COMPANY.json INVENTORY.json REGISTRY.json");
  const master = read(new URL("../config/workspace-template.json", import.meta.url));
  const blueprint = read(new URL("../config/company-blueprint.json", import.meta.url));
  const policy = read(new URL("../config/business-rules.json", import.meta.url));
  console.log(JSON.stringify(plan(master, blueprint, read(company), read(inventory), read(registry), policy), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
