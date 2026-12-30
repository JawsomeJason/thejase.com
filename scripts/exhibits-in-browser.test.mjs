import assert from "node:assert/strict";
import { test } from "node:test";
import { home, inBrowser } from "./in-browser.mjs";

test("every link to another company names a page and a screen that exist", async () => {
  const screensOf = Object.fromEntries((await inBrowser("chromium", ["/hgtv/#mvp/home", "/diy-network/#mvp/kitchens"], async (page, address) => {
    await page.goto(home + address);
    await page.waitForFunction(() => [...document.querySelectorAll("#mvp *")].some(({ screens }) => screens));
    return [address.split("#")[0], await page.evaluate(() => {
      const host = [...document.querySelectorAll("#mvp *")].find(({ screens }) => screens);
      const { names, show } = host.screens;
      return { names, links: names.flatMap((name) => { show(name); return [...host.shadowRoot.querySelectorAll("a[data-to]")].map((link) => link.getAttribute("href")); }) };
    })];
  })));
  const links = Object.values(screensOf).flatMap(({ links }) => links);
  assert.ok(links.length > 20, `found ${links.length} links`);
  for (const link of links) {
    const [page, screen] = link.split("#mvp/");
    assert.ok(screensOf[page]?.names.includes(screen), link);
  }
});

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: each line of the editor opens and closes its day, by keys and by a press, and the demonstration can start again`, async () => {
    await inBrowser(engine, ["/food-network/"], async (page, address) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(home + address);
      const piece = page.locator(".twelve-days");
      await piece.scrollIntoViewIfNeeded();
      await page.waitForSelector(".twelve-days[data-ready]");
      const reset = () => piece.evaluate((host) => host.story.reset());
      const status = () => piece.getByRole("status").textContent();
      const day = (at) => piece.locator(".cocktails > li").nth(at - 1);
      await reset();
      assert.equal(await status(), "5 of 12 days are open");
      assert.match(await day(6).textContent(), /^Day 6, not open yet$/);

      for (const line of await piece.getByRole("checkbox").all()) {
        await line.focus();
        if (!(await line.isChecked())) await page.keyboard.press("Space");
      }
      assert.equal(await status(), "12 of 12 days are open");
      assert.ok(await day(12).getByRole("heading", { name: "Candy Cane Cooler" }).isVisible());
      assert.ok(!(await day(12).locator(".cover").isVisible()), "an open day still says that it is not open");

      await piece.getByRole("checkbox", { name: "Day 12, Candy Cane Cooler" }).focus();
      await page.keyboard.press("Space");
      assert.equal(await day(12).getByRole("heading").count(), 0, "a closed day tells its cocktail");
      await day(12).click();
      assert.equal(await status(), "12 of 12 days are open");
      await reset();
      assert.equal(await status(), "5 of 12 days are open");
    });
  });
