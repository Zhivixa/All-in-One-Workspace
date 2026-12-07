import {readFileSync} from "node:fs";
import {planProduct} from "./product-planner.mjs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
try {
 const args=process.argv.slice(2);
 if(args.length<2||args.length>3||args.some(x=>x.startsWith("--")))throw Error("Usage: node tools/plan-product.mjs COMPANY.json REQUEST.json [EXISTING_PRODUCT.json]");
 const template=read(new URL("../config/product-template.json",import.meta.url));
 const blueprint=read(new URL("../config/company-blueprint.json",import.meta.url));
 const output=planProduct(template,blueprint,read(args[0]),read(args[1]),args[2]?read(args[2]):null);
 console.log(JSON.stringify(output,null,2));
} catch(error) {
 console.error(error.message);
 process.exitCode=1;
}
