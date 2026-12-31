import assert from "node:assert/strict";
import { test } from "node:test";
import { BENEFITS, PLANS } from "../src/exhibits/clover-health/plans/rows.js";
import { home, inBrowser } from "./in-browser.mjs";

const ADDRESS = "/clover-health/";

const open = async (page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(home + ADDRESS);
  await page.locator("#plans .frame").evaluate((frame) => frame.scrollIntoView({ block: "start", behavior: "instant" }));
  return (selector) => page.locator(`.plans-window ${selector}`);
};

for (const engine of ["chromium", "webkit", "firefox"]) {
  test(`${engine}: a cell of the plans table has the name of its benefit and of its plan`, async () => {
    await inBrowser(engine, [ADDRESS], async (page) => {
      await open(page);
      const table = page.getByRole("table", { name: "Available plans" });
      for (const { name } of PLANS) assert.equal(await table.getByRole("columnheader", { name, exact: true }).count(), 1, name);
      for (const { name, has } of BENEFITS) {
        const row = table.getByRole("row").filter({ has: page.getByRole("rowheader").filter({ has: page.getByText(name, { exact: true }) }) });
        assert.equal(await row.count(), 1, name);
        assert.deepEqual(await row.getByRole("cell").getByRole("img").evaluateAll((all) => all.map((it) => it.getAttribute("aria-label") === "Included")), has, name);
      }
    });
  });

  test(`${engine}: the buttons of the plans stay in the window while the table scrolls, and no link leads out of it`, async () => {
    await inBrowser(engine, [ADDRESS], async (page) => {
      const part = await open(page);
      const { x, y: top } = await part(".page").boundingBox();
      await page.mouse.move(x + 60, top + 200);
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(200);
      assert.equal(await part(".page").evaluate(({ scrollTop }) => scrollTop), 0, "the table stops the page before anybody pressed it");
      await page.locator("#plans .frame").evaluate((frame) => frame.scrollIntoView({ block: "start", behavior: "instant" }));
      await part(".name").first().click();
      const box = await part(".page").boundingBox();
      for (const down of [0, 600, 1200]) {
        await part(".page").evaluate((window, top) => window.scrollTo({ top, behavior: "instant" }), down);
        const { y, height } = await part(".select").first().boundingBox();
        assert.equal(await part(".page").evaluate(({ scrollTop }) => scrollTop), down);
        assert.ok(y > box.y && y + height <= box.y + box.height + 1, `at ${down}`);
      }
      assert.equal(await part("a[href]").count(), 0);
    });
  });
}

test("the names of the benefits stand beside the prices in a wide window and above them in a narrow one, and nothing is cut", async () => {
  await inBrowser("chromium", [ADDRESS], async (page) => {
    const part = await open(page);
    for (let width = 320; width <= 3200; width += width < 1920 ? 40 : 320) {
      await page.setViewportSize({ width, height: 1063 });
      const found = await part(".page").evaluate((window) => {
        const [name, price] = window.querySelectorAll("tbody tr:nth-child(2) :is(th,td)");
        return { wide: window.clientWidth >= 1878, beside: name.getBoundingClientRect().top === price.getBoundingClientRect().top, over: window.scrollWidth - window.clientWidth };
      });
      assert.equal(found.beside, found.wide, `at ${width}`);
      assert.ok(found.over <= 0, `${found.over} px too wide at ${width}`);
    }
  });
});
