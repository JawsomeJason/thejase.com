import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { home } from "./in-browser.mjs";

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: no tile opens before somebody points at it, and then the film of Kickstarter plays`, async () => {
    const browser = await playwright[engine].launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1512, height: 982 } });
      await page.goto(home);
      await page.waitForTimeout(3000);
      assert.equal(await page.locator(".tile:is(.pointed, .held)").count(), 0);
      const time = () => page.evaluate(() => document.querySelector("#kickstarter .old-site").shadowRoot.querySelector("video")?.currentTime ?? 0);
      assert.equal(await time(), 0);
      await page.hover("#kickstarter");
      await page.waitForTimeout(2500);
      assert.ok((await time()) > 0.5, `the film got to ${await time()} s`);
    } finally {
      await browser.close();
    }
  });
