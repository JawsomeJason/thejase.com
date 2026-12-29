import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { brands, home } from "./in-browser.mjs";

test("on a phone every tile opens once while somebody scrolls down the wall", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" })).newPage();
    await page.goto(home);
    const opened = await page.evaluate(async () => {
      const seen = [];
      const end = document.querySelector(".wall").getBoundingClientRect().bottom;
      for (let y = 40; y < end; y += 20) {
        scrollTo(0, y);
        await new Promise((next) => requestAnimationFrame(() => requestAnimationFrame(next)));
        const now = document.querySelector(".tile.pointed")?.id;
        if (now && now !== seen.at(-1)) seen.push(now);
      }
      return seen;
    });
    assert.deepEqual(opened.toSorted(), brands.toSorted());
  } finally {
    await browser.close();
  }
});

for (const [engine, tab] of [["chromium", "Tab"], ["firefox", "Tab"], ["webkit", "Alt+Tab"]])
  test(`${engine}: Tab brings each tile of the wall whole into view, and reaches the box on the blank one`, async () => {
    const browser = await playwright[engine].launch();
    try {
      for (const width of [1512, 412]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
        await page.goto(home);
        const reached = new Set();
        for (let press = 0; press < 25; press++) {
          await page.keyboard.press(tab);
          const at = await page.evaluate(() => {
            const { activeElement } = document;
            const tile = activeElement.closest(".tile");
            if (!tile) return;
            const { top, bottom } = tile.getBoundingClientRect();
            return { id: tile.id, kind: activeElement.localName, isWhole: top >= 0 && bottom <= innerHeight };
          });
          if (!at) continue;
          assert.ok(at.isWhole, `${width}: ${at.id} is cut off`);
          assert.notEqual(at.kind, "video", `${width}: the film takes the focus`);
          reached.add(at.kind === "textarea" ? "box" : at.id);
        }
        assert.deepEqual([...reached].sort(), ["box", ...brands].sort(), `${width}`);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  });
