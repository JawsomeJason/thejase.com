import assert from "node:assert/strict";
import { test } from "node:test";
import { eachExhibit, pressAll } from "./hotspots.mjs";

test("on a phone a finger gets the same answer", async () => {
  const phone = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true };
  assert.deepEqual(await eachExhibit("chromium", phone, (page, name, again) => pressAll(page, name, again, ({ x, y }) => page.touchscreen.tap(x, y))), []);
});

test("no outline comes while a story plays by itself", async () => {
  assert.deepEqual(await eachExhibit("chromium", { reducedMotion: "no-preference" }, async (page, name) => {
    await page.evaluate(() => {
      window.outlines = 0;
      new MutationObserver((records) => { window.outlines += records.flatMap(({ addedNodes }) => [...addedNodes]).filter((node) => node.className === "hotspots").length; }).observe(document.body, { subtree: true, childList: true });
    });
    await page.waitForTimeout(6000);
    return await page.evaluate(() => window.outlines) ? [`${name}: outlines while it plays`] : [];
  }), []);
});
