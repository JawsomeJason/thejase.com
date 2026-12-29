import assert from "node:assert/strict";
import { before, test } from "node:test";
import { home, inBrowser } from "./in-browser.mjs";

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: the lamp of the table stops for a hand, the menu gives the focus back, and with reduced motion nothing goes by itself`, async () => {
    await inBrowser(engine, ["/"], async (page) => {
      const goNear = async () => {
        await page.goto(home);
        await page.evaluate(() => scrollTo(0, document.querySelector(".table").getBoundingClientRect().top + scrollY));
        await page.waitForSelector(".table .film-player.is-cover");
      };
      await goNear();
      await page.waitForSelector(".table .stop:not([hidden])");
      await page.locator(".pull").focus();
      await page.waitForSelector(".table .stop", { state: "hidden" });
      await page.keyboard.press("Enter");
      await page.waitForSelector(".pull-choices:popover-open");
      await page.waitForSelector(".pull-choices:focus");
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("Enter");
      assert.ok(await page.evaluate(() => document.activeElement.matches(".pull")));

      await goNear();
      await page.waitForSelector(".table .stop:not([hidden])");
      await page.locator(".table .stop").focus();
      await page.keyboard.press("Enter");
      assert.ok(await page.evaluate(() => document.activeElement.matches(".knob input")), "the pause button took the focus with it");

      for (const come of [goNear, () => page.goto(home)]) {
        await come();
        await page.locator(".pull").focus();
        await page.waitForTimeout(1500);
        assert.ok(await page.locator(".table .stop").isHidden(), "the lamp went round over a hand");
      }

      await page.emulateMedia({ reducedMotion: "reduce" });
      await goNear();
      await page.waitForTimeout(1500);
      assert.ok(await page.locator(".table .stop").isHidden());
      assert.equal(await page.inputValue(".knob input"), "315");
    });
  });

test("the corner card on the home page is cut and drawn", async () => {
  const [cut] = await inBrowser("chromium", ["/"], async (page) => {
    await page.goto(home);
    return page.locator(".table .corner > p").evaluate((note) => getComputedStyle(note, "::before").clipPath);
  });
  assert.match(cut, /^shape\(/);
});
