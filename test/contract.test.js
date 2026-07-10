import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const artifact = JSON.parse(fs.readFileSync(new URL("../artifacts/BaseBuildLog.json", import.meta.url), "utf8"));
const source = fs.readFileSync(new URL("../contracts/BaseBuildLog.sol", import.meta.url), "utf8");
const functions = new Set(artifact.abi.filter((item) => item.type === "function").map((item) => item.name));

test("produces deployable bytecode", () => {
  assert.ok(artifact.bytecode.startsWith("0x"));
  assert.ok(artifact.bytecode.length > 1000);
});

test("exposes the complete build log workflow", () => {
  for (const name of ["createProject", "addMilestone", "setProjectActive", "getProject", "getMilestones"]) {
    assert.ok(functions.has(name), `Missing ABI function: ${name}`);
  }
});

test("does not contain fund custody or dangerous execution primitives", () => {
  assert.doesNotMatch(source, /\bpayable\b/);
  assert.doesNotMatch(source, /\bdelegatecall\b/);
  assert.doesNotMatch(source, /\bselfdestruct\b/);
  assert.doesNotMatch(source, /\.transfer\s*\(/);
});
