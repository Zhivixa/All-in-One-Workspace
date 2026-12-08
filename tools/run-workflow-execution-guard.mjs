import {appendFileSync} from "node:fs";
import {workflowExecutionGuard} from "./workflow-execution-guard.mjs";
const result=await workflowExecutionGuard({supersede:process.argv[2]==="sync"});
console.log("AIO_EXECUTION_GUARD "+JSON.stringify(result));
if(!process.env.GITHUB_OUTPUT)throw Error("Missing GitHub step output");
appendFileSync(process.env.GITHUB_OUTPUT,"allowed="+result.allowed+"\ndeadline="+(result.deadline??0)+"\n");
