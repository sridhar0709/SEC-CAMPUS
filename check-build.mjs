import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
const worker=readFileSync("dist/server/index.js","utf8");
assert.ok(existsSync("dist/.openai/hosting.json"));
for (const file of ["index.html","style.css","app.js"]) {
  assert.ok(worker.includes(JSON.stringify(readFileSync(file,"utf8"))),file+" was not bundled");
}
console.log("Verified the three client assets and hosting manifest.");
