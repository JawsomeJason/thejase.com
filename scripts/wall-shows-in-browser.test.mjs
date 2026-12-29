import assert from "node:assert/strict";
import { after, test } from "node:test";
import playwright from "playwright";
import { home, visit } from "./in-browser.mjs";

async function watchKickstarter(engine, act, { address = "/", reducedMotion = "no-preference", viewport = { width: 1512, height: 830 } } = {}) {
  const browser = await playwright[engine].launch();
  try {
    const page = await (await browser.newContext({ viewport, reducedMotion })).newPage();
    await page.addInitScript(() => addEventListener("load", () => {
      const tile = document.querySelector("#kickstarter");
      const since = performance.now();
      window.seen = [];
      if (tile) new MutationObserver(() => {
        const isOpen = tile.classList.contains("pointed");
        if (isOpen !== (window.seen.length % 2 === 1)) window.seen.push(performance.now() - since);
      }).observe(tile, { attributeFilter: ["class"] });
    }));
    await page.goto(home + address, { waitUntil: "load" });
    await act?.(page);
    await page.waitForFunction(() => location.pathname === "/" && window.seen);
    await page.waitForTimeout(address === "/" && !act ? 6500 : 2500);
    return { seen: await page.evaluate(() => window.seen), played: await page.evaluate(() => document.querySelector("#kickstarter .old-site").shadowRoot.querySelector("video").currentTime) };
  } finally {
    await browser.close();
  }
}

const REASONS = {
  "somebody points at a tile": [(page) => page.hover("#humu")],
  "somebody scrolls": [(page) => page.mouse.wheel(0, 40)],
  "somebody presses a key": [(page) => page.keyboard.press("Shift")],
  "somebody presses the page": [(page) => page.mouse.click(300, 500)],
  "the tile is not in view": [undefined, { viewport: { width: 1512, height: 200 } }],
  "less motion is asked for": [undefined, { reducedMotion: "reduce" }],
  "it has played in this visit": [(page) => page.evaluate(() => sessionStorage.getItem("wall:shown")).then(() => page.reload())],
  "somebody comes from another page": [(page) => page.click("body > .top > .who"), { address: "/humu/" }],
};

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: the Kickstarter tile opens by itself, plays its film and shuts within five seconds`, async () => {
    const { seen, played } = await watchKickstarter(engine);
    assert.equal(seen.length, 2);
    assert.ok(seen[0] > 1000 && seen[0] < 2500, `opened after ${seen[0]} ms`);
    assert.ok(seen[1] - seen[0] < 4500, `stayed open for ${seen[1] - seen[0]} ms`);
    assert.ok(played > 2, `the film got to ${played} s`);
  });

test("the Kickstarter tile stays shut when there is a reason", async () => {
  const wrong = await Promise.all(Object.entries(REASONS).map(async ([reason, [act, how]]) => ((await watchKickstarter("chromium", act ?? (() => {}), how)).seen.length ? reason : [])));
  assert.deepEqual(wrong.flat(), []);
});
