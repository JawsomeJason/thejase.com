import assert from "node:assert/strict";
import { test } from "node:test";
import { FILES, partsOf } from "./browser-part.mjs";

test("the parts of the browser tests hold each file once", () => {
  for (const count of [1, 6, FILES.length]) {
    const parts = partsOf(FILES, count);
    assert.equal(parts.length, count);
    assert.ok(parts.every((files) => files.length > 0));
    assert.deepEqual(parts.flat().sort(), FILES.toSorted());
  }
});

test("a file without a time runs too, and a long file stands alone", () => {
  assert.deepEqual(partsOf(["short", "new", "long"], 2, { long: 300, short: 5 }), [["long"], ["new", "short"]]);
});
