import assert from "node:assert/strict";
import { test } from "node:test";
import { inBrowser, home } from "./in-browser.mjs";

const open = async (page, width = 1512) => {
  await page.setViewportSize({ width, height: 860 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${home}/hgtv/`);
  const site = page.locator(".old-site[data-site=hgtv]");
  return { site, tab: (name) => site.locator(".tabs").getByRole("button", { name, exact: true }), menu: (name) => site.getByRole("group", { name, exact: true }) };
};

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: a tab opens its menu by a press, and the menu closes`, async () => {
    await inBrowser(engine, ["/hgtv/"], async (page) => {
      const { site, tab, menu } = await open(page);
      assert.equal(await tab("Design Star").count(), 0, "this tab has no menu");
      await tab("Crafts").click();
      await menu("Crafts").waitFor();
      assert.match(await menu("Crafts").innerText(), /Inside Crafts:[^]*TV Shows:[^]*Popular Features:/i);
      await tab("Kitchens").click();
      await menu("Kitchens").waitFor();
      assert.equal(await site.locator(".fly:popover-open").count(), 1, "one menu at a time");
      await menu("Kitchens").getByRole("button", { name: "Close" }).click();
      await menu("Kitchens").waitFor({ state: "hidden" });
      await tab("Kitchens").click();
      await menu("Kitchens").waitFor();
      await page.keyboard.press("Escape");
      await menu("Kitchens").waitFor({ state: "hidden" });
      const row = site.locator(".rate .pages");
      assert.equal(await row.evaluate((list) => { list.scrollTo({ left: list.clientWidth, behavior: "instant" }); return Math.round(list.scrollLeft / list.clientWidth); }), 1, "the photos move");
    });
  });

test("chromium: a menu comes under the pointer and under its tab, and the arrows show the next photos", async () => {
  await inBrowser("chromium", ["/hgtv/"], async (page) => {
    const { site, tab, menu } = await open(page);
    await tab("Landscaping").hover();
    await menu("Landscaping").waitFor();
    const [above, below] = await Promise.all([tab("Landscaping").boundingBox(), menu("Landscaping").boundingBox()]);
    assert.ok(Math.abs(above.x - below.x) < 3 && below.y >= above.y + above.height, "it hangs under its tab");
    await page.mouse.move(700, 850);
    await menu("Landscaping").waitFor({ state: "hidden" });
    const row = site.locator(".vids .pages"), box = await row.evaluate((list) => { const { right, top } = list.parentElement.getBoundingClientRect(); return { right, top, z: list.getBoundingClientRect().width / list.offsetWidth }; });
    await page.mouse.click(box.right - 23 * box.z, box.top + 28 * box.z);
    await page.waitForFunction((list) => list.scrollLeft > 0, await row.elementHandle());
    assert.equal(await row.evaluate((list) => Math.round(list.scrollLeft / list.clientWidth)), 1);
  });
});

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: Escape shuts an open menu first, and only then leads back to the companies`, async () => {
    await inBrowser(engine, ["/"], async (page) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(home);
      await page.locator('a[href="/hgtv/"]').first().click();
      await page.waitForURL("**/hgtv/");
      const site = page.locator(".old-site[data-site=hgtv]"), menu = site.getByRole("group", { name: "Crafts", exact: true });
      await site.locator(".tabs").getByRole("button", { name: "Crafts" }).click();
      await menu.waitFor();
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
      assert.equal(new URL(page.url()).pathname, "/hgtv/");
      await page.keyboard.press("Escape");
      await page.waitForURL(`${home}/`);
    });
  });
