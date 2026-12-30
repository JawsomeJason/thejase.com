import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { home } from "./in-browser.mjs";

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: no tile opens before somebody points at it, and then Kickstarter shows its reward form`, async () => {
    const browser = await playwright[engine].launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1512, height: 982 } });
      await page.goto(home);
      await page.waitForTimeout(3000);
      assert.equal(await page.locator(".tile:is(.pointed, .held)").count(), 0);
      await page.hover("#kickstarter");
      await page.waitForTimeout(2500);
      const seen = await page.evaluate(() => {
        const card = document.querySelector("#kickstarter .old-site").shadowRoot.querySelector(".card");
        const { left, top, width, height } = card.getBoundingClientRect();
        const isShown = document.querySelector("#kickstarter").contains(document.elementFromPoint(left + width / 2, top + height / 2));
        return { isShown, isLoaded: card.querySelector("img").naturalWidth > 0, words: card.innerText.replace(/\s+/g, " ") };
      });
      assert.deepEqual(seen, { isShown: true, isLoaded: true, words: "Tumble $45 12 left of 150" });
    } finally {
      await browser.close();
    }
  });
