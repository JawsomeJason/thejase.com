import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { home, inBrowser } from "./in-browser.mjs";

test("without a script the blank tile asks its question and leads to the form, and the knob is no slider", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1512, height: 900 }, javaScriptEnabled: false });
    await page.goto(home);
    assert.equal(await page.locator(".yours .fields").evaluate((fields) => getComputedStyle(fields).opacity), "1");
    assert.ok(await page.locator(".yours h2").isVisible());
    assert.equal(await page.locator(".knob input").isVisible(), false);
    await page.locator(".yours a").click();
    assert.equal(new URL(page.url()).pathname, "/contact/");
  } finally {
    await browser.close();
  }
});

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: the wall comes nearer while the blank tile opens into the form, and goes back when it shuts`, async () => {
    const [moves] = await inBrowser(engine, ["/"], async (page) => {
      await page.addInitScript(() => {
        const start = document.startViewTransition.bind(document);
        document.startViewTransition = (change) => {
          const move = start(change);
          move.ready.then(() => {
            const parts = document.getAnimations().filter(({ effect }) => effect.pseudoElement?.startsWith("::view-transition"));
            const wallOf = (which) => getComputedStyle(document.documentElement, `::view-transition-${which}(root)`);
            const sizeOf = (which) => new DOMMatrix(wallOf(which).transform).a;
            for (const part of parts) { part.pause(); part.currentTime = 100; }
            const way = document.documentElement.className.match(/going-(in|out)/)?.[1];
            (window.zooms ??= []).push({ way, isNear: sizeOf(way === "in" ? "old" : "new") > 1.1 });
            move.skipTransition();
          });
          return move;
        };
      });
      await page.goto(home);
      await page.locator(".yours textarea").click();
      await page.waitForFunction(() => window.zooms?.length === 1 && !document.documentElement.matches(".going-in"));
      await page.keyboard.press("Escape");
      return page.waitForFunction(() => window.zooms?.length === 2 && window.zooms).then((zooms) => zooms.jsonValue());
    });
    assert.deepEqual(moves, [{ way: "in", isNear: true }, { way: "out", isNear: true }]);
  });

test("the open form covers the whole page, header and table included", async () => {
  const [found] = await inBrowser("chromium", ["/"], async (page) => {
    await page.goto(home);
    await page.waitForFunction(() => document.querySelector(".yours.is-drawn"));
    await page.locator(".yours textarea").click();
    await page.waitForFunction(() => document.querySelector(".yours[data-open]") && !document.documentElement.matches(".going-in"));
    return page.evaluate(() => {
      const form = document.querySelector(".yours");
      const through = [];
      for (let y = 30; y < innerHeight - 30; y += 30) for (let x = 40; x < innerWidth - 40; x += 40) if (document.elementFromPoint(x, y)?.closest(".yours") !== form) through.push([x, y]);
      return { through, ground: getComputedStyle(form).backgroundColor };
    });
  });
  assert.deepEqual(found.through, []);
  assert.equal(found.ground, "rgb(239, 241, 243)");
});

test("the fields and the button have the same edge on the wall as on the page of the form", async () => {
  const feet = await inBrowser("chromium", ["/", "/contact/"], async (page, address) => {
    await page.goto(home + address);
    return page.locator("form.ask .formed").evaluateAll((parts) => parts.map((part) => [part.name || part.type, Number(getComputedStyle(part).getPropertyValue("--thejase-formed-foot") || 1)]));
  });
  assert.ok(feet[0].length > 3);
  assert.deepEqual(feet[0], feet[1]);
});
