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
      await t.test(`the white edge has one width round every thing on ${address}`, async () => {
        const page = await open(address, { reducedMotion: "reduce" });
        const wrong = await page.locator(".table [data-thing]").evaluateAll((things) => things.flatMap((thing) => {
          const face = getComputedStyle(thing.querySelector(".face"), "::before");
          const sides = [face.top, face.right, face.bottom, face.left].map(parseFloat);
          return sides[0] < -5 && Math.max(...sides) - Math.min(...sides) < 0.5 ? [] : [`${thing.dataset.thing}: ${sides}`];
        }));
        assert.deepEqual(wrong, []);
        assert.match(await page.locator("[data-thing=frame] .face").evaluate((face) => getComputedStyle(face, "::before").clipPath), /^shape\(/, "the sticker of the frame is a rectangle");
      });

    await t.test("a sticker lifts under the pointer, and not for people who ask for less motion", async () => {
      const lift = async (options) => {
        const page = await open("/labs/", options);
        await page.locator("[data-thing=bump] summary").hover();
        await page.waitForTimeout(500);
        return page.locator("[data-thing=bump] .sticker").evaluate((sticker) => getComputedStyle(sticker).transform);
      };
      assert.match(await lift(), /^matrix3d/);
      assert.equal(await lift({ reducedMotion: "reduce" }), "none");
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
