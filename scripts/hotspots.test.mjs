import assert from "node:assert/strict";
import { test } from "node:test";
import { eachExhibit, pressAll } from "./hotspots.mjs";

test("each press in an exhibit either changes something or shows the hotspots", async () => {
  assert.deepEqual(await eachExhibit("chromium", { hasScreens: true }, (page, name, again) => pressAll(page, name, again, ({ x, y }) => page.mouse.click(x, y))), []);
});
