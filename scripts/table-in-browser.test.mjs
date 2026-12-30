import assert from "node:assert/strict";
import { test } from "node:test";
import { home, inBrowser } from "./in-browser.mjs";

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: the lamp of the table waits for a hand, the page takes its light, and the menu gives the focus back`, async () => {
    await inBrowser(engine, ["/"], async (page) => {
      await page.goto(home);
      await page.evaluate(() => scrollTo(0, document.querySelector(".table").getBoundingClientRect().top + scrollY));
      await page.waitForSelector(".table .film-player.is-cover");
      await page.waitForTimeout(1500);
      const lamp = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--thejase-light-direction"));
      assert.ok(await page.locator(".table .stop").isHidden());
      assert.equal(await page.inputValue(".knob input"), "330");
      assert.equal(await lamp(), "330deg");

      await page.locator(".knob input").focus();
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--thejase-light-direction") === "345deg", undefined, { timeout: 5000 });

      await page.locator(".pull").focus();
      await page.keyboard.press("Enter");
      await page.waitForSelector(".pull-choices:popover-open");
      await page.waitForSelector(".pull-choices:focus");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("Enter");
      assert.ok(await page.evaluate(() => document.activeElement.matches(".pull")));
    });
  });

test("the corner card on the home page is cut and drawn", async () => {
  const [cut] = await inBrowser("chromium", ["/"], async (page) => {
    await page.goto(home);
    return page.locator(".table .corner > p").evaluate((note) => getComputedStyle(note, "::before").clipPath);
  });
  assert.match(cut, /^shape\(/);
});
