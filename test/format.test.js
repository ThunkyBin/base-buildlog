import test from "node:test";
import assert from "node:assert/strict";
import { shortAddress, safeHttpUrl } from "../src/format.js";

test("shortens EVM addresses for compact UI", () => {
  assert.equal(shortAddress("0x078c759c7ca71f9b402f6a8344a03100341fa188"), "0x078c…a188");
});

test("allows only web proof links", () => {
  assert.equal(safeHttpUrl("javascript:alert(1)"), null);
  assert.equal(safeHttpUrl("https://basescan.org/tx/0x123"), "https://basescan.org/tx/0x123");
});
