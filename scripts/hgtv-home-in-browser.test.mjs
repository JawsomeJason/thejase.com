import assert from "node:assert/strict";
import { test } from "node:test";
import * as playwright from "playwright";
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
      const rate = site.locator(".rate"), at = () => rate.locator(".pages").evaluate((row) => Math.round(row.scrollLeft / row.clientWidth));
      await rate.getByRole("button", { name: "Next photos" }).click();
      await rate.locator("i:nth-child(2).on").waitFor();
      assert.equal(await at(), 1, "the arrow shows the next photos");
      await rate.getByRole("button", { name: "Previous photos" }).click();
      await rate.locator("i:nth-child(1).on").waitFor();
      assert.equal(await at(), 0, "and the ones before");
    });
  });

for (const engine of ["chromium", "webkit"])
  test(`${engine}: a mouse on an arrow moves each row of photos, and the row stays there while photos arrive`, async () => {
    const wrong = await inBrowser(engine, [1151, 1512, 1920], async (page, width) => {
      await page.route("**/*.avif", async (route) => { await new Promise((done) => setTimeout(done, 100)); await route.continue(); });
      const { site } = await open(page, width);
      await page.setViewportSize({ width, height: 1200 });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.waitForTimeout(800);
      const wrong = [], edge = await page.locator(".window").first().evaluate((window) => window.getBoundingClientRect().bottom);
      for (const turn of await site.locator(".turn").all()) {
        const row = turn.locator("+ .pages"), name = await row.getAttribute("aria-label");
        const next = await turn.locator("button:not(.back)").boundingBox();
        if (next.y + next.height > edge) continue;   // under the edge of the frame no mouse reaches it
        await page.mouse.click(next.x + next.width / 2, next.y + next.height / 2);
        await page.waitForTimeout(1000);
        const at = await row.evaluate((row) => Math.round(row.scrollLeft / row.clientWidth));
        if (at !== 1) wrong.push(`${name} at ${width}px shows page ${at + 1} after a press on next`);
      }
      return wrong;
    });
    assert.deepEqual(wrong.flat(), []);
  });

test("chromium: a menu comes under the pointer and under its tab", async () => {
  await inBrowser("chromium", ["/hgtv/"], async (page) => {
    const { tab, menu } = await open(page);
    await tab("Landscaping").hover();
    await menu("Landscaping").waitFor();
    const [above, below] = await Promise.all([tab("Landscaping").boundingBox(), menu("Landscaping").boundingBox()]);
    assert.ok(Math.abs(above.x - below.x) < 3 && below.y >= above.y + above.height, "it hangs under its tab");
    await page.mouse.move(700, 850);
    await menu("Landscaping").waitFor({ state: "hidden" });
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

test("the Tab key goes through the whole page and brings a row of photos into its frame", async () => {
  await inBrowser("chromium", [[1280, 900], [1151, 900]], async (page, [width, height]) => {
    await open(page, width);
    await page.setViewportSize({ width, height });
    const rows = [];
    for (let stop = 0; stop < 30; stop++) {
      await page.keyboard.press("Tab");
      rows.push(await page.evaluate(() => {
        const frame = document.querySelector(".slot.old"), focused = frame.querySelector(".old-site").shadowRoot.activeElement;
        if (!focused?.matches(".pages")) return;
        const [row, edge] = [focused, frame].map((part) => part.getBoundingClientRect());
        return row.top >= edge.top && row.top < edge.bottom && focused.ariaLabel;
      }));
    }
    assert.deepEqual(rows.filter((row) => row !== undefined && row !== null), ["HGTV Videos", "Rate My Space"]);
  });
});

test("on a phone each tab comes into its row by the Tab key, and opens its menu without a script", async () => {
  await inBrowser("chromium", ["/hgtv/"], async (page) => {
    await open(page, 390);
    const tabs = page.locator(".old-site[data-site=hgtv] .tabs button[interestfor]");
    await tabs.first().focus();
    for (let at = 0; at < await tabs.count(); at++) {
      assert.ok(await tabs.nth(at).evaluate((tab) => {
        const [own, row] = [tab, tab.closest(".tabs")].map((part) => part.getBoundingClientRect());
        return tab.matches(":focus") && own.left >= row.left && own.right <= row.right && own.bottom <= row.bottom;
      }), `tab ${at + 1} has the focus and is whole`);
      await page.keyboard.press("Tab");
    }
  });
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.goto(`${home}/hgtv/`);
    await page.getByRole("button", { name: "Crafts", exact: true }).click();
    await page.getByRole("group", { name: "Crafts", exact: true }).waitFor();
  } finally {
    await browser.close();
  }
});
