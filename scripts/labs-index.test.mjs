import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import axe from "axe-core";
import playwright from "playwright";
import { serve } from "./serve.mjs";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
let site;
before(async () => { site = await serve(DIST); });
after(() => site.close());

for (const engine of ["chromium", "webkit", "firefox"]) {
  test(`${engine}: Labs shows each small thing as a sticker that works`, async (t) => {
    const browser = await playwright[engine].launch();
    t.after(() => browser.close());
    const open = async (address, options) => {
      const context = await browser.newContext({ viewport: { width: 1512, height: 900 }, ...options });
      const page = await context.newPage();
      page.on("pageerror", (error) => assert.fail(error));
      await page.goto(site.origin + address);
      return page;
    };

    await t.test("each page of a thing has a name on the table that leads to it", async () => {
      const page = await open("/labs/", { reducedMotion: "reduce" });
      const names = await page.locator(".table .name a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
      const pages = readdirSync(`${DIST}labs`).filter((name) => existsSync(`${DIST}labs/${name}/index.html`) && name !== "live-chat").map((slug) => `/labs/${slug}/`);
      assert.deepEqual(names.toSorted(), pages.toSorted());
    });

    for (const address of ["/", "/labs/"])
      await t.test(`every thing on ${address} stands on the sheet of the page, and the frame keeps the hollow under its tab`, async () => {
        const page = await open(address, { reducedMotion: "reduce" });
        await page.waitForFunction(() => document.querySelector(".sticker") && !document.querySelector(".sticker:not(:has(> .formed-sheet))"), null, { timeout: 5000 });   // one sheet comes after the other
        assert.match(await page.locator("[data-thing=frame] > .sticker").evaluate((sticker) => getComputedStyle(sticker).getPropertyValue("--thejase-tiled-across")), /^-\d/, "the frame has a rectangle under it");
      });

    await t.test("a thing rises under the pointer", async () => {
      const page = await open("/labs/");
      const height = () => page.locator("[data-thing=bump] > .sticker").evaluate((sticker) => Number(getComputedStyle(sticker).getPropertyValue("--thejase-formed-now")));
      const rest = await height();
      await page.locator("[data-thing=bump] summary").hover();
      await page.waitForTimeout(400);
      assert.ok((await height()) > rest);
    });

    await t.test("the plug of the small chat works with the keyboard and without a script", async () => {
      const page = await open("/labs/", { javaScriptEnabled: false });
      const arrived = page.locator("[data-thing=chat] [role=group]").last().locator(".is-new");
      assert.equal(await arrived.isVisible(), false);
      await page.getByRole("switch", { name: "Plug" }).press("Space");
      await arrived.waitFor({ state: "visible" });
    });

    for (const width of [1512, 390])
      await t.test(`axe finds nothing and nothing scrolls sideways at ${width}`, async () => {
        const page = await open("/labs/", { viewport: { width, height: 860 }, reducedMotion: "reduce" });
        await page.evaluate(axe.source);
        const { violations } = await page.evaluate(() => window.axe.run());
        assert.deepEqual(violations.map(({ id, nodes }) => `${id}: ${nodes[0].target}`), []);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      });
  });
}
