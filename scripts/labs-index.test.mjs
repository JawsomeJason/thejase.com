import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import axe from "axe-core";
import playwright from "playwright";
import { stayHome } from "./in-browser.mjs";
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
      await stayHome(context);
      const page = await context.newPage();
      page.on("pageerror", (error) => assert.fail(error));
      await page.goto(site.origin + address);
      return page;
    };

    await t.test("each name on the table leads to a page of its own", async () => {
      const page = await open("/labs/", { reducedMotion: "reduce" });
      const names = await page.locator(".table .name a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
      const pages = readdirSync(`${DIST}labs`).filter((name) => existsSync(`${DIST}labs/${name}/index.html`) && name !== "live-chat").map((slug) => `/labs/${slug}/`);
      assert.ok(names.length > 0 && new Set(names).size === names.length);
      const others = await page.locator(".others h3 a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
      assert.deepEqual([...names, ...others].toSorted(), pages.toSorted(), "a page of a small thing is not in Labs, or stands there two times");
      assert.ok(others.includes("/labs/headings/"));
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
      });

    await t.test("a sticker lifts under the pointer, and not for people who ask for less motion", async () => {
      const lift = async (options) => {
        const page = await open("/labs/", options);
        await page.locator("[data-thing=thermostat] .thermostat").hover();
        return page;
      };
      const page = await lift();
      await page.waitForFunction(() => getComputedStyle(document.querySelector("[data-thing=thermostat] .sticker")).transform.startsWith("matrix3d"), null, { timeout: 8000 });
      const calm = await lift({ reducedMotion: "reduce" });
      await calm.waitForTimeout(500);
      assert.equal(await calm.locator("[data-thing=thermostat] .sticker").evaluate((sticker) => getComputedStyle(sticker).transform), "none");
    });

    await t.test("the gray ground reaches both sides of a very wide window", async () => {
      const page = await open("/labs/", { viewport: { width: 3078, height: 1324 }, reducedMotion: "reduce" });
      const shot = (x) => page.screenshot({ clip: { x, y: 600, width: 8, height: 8 } });
      const [left, inside, right] = [await shot(4), await shot(450), await shot(3066)];
      assert.ok(left.equals(inside) && right.equals(inside), "it is cut off");
    });

    for (const width of [1512, 1280, 390])
      await t.test(`axe finds nothing and nothing scrolls sideways at ${width}`, async () => {
        const page = await open("/labs/", { viewport: { width, height: 860 }, reducedMotion: "reduce" });
        await page.evaluate(axe.source);
        const { violations } = await page.evaluate(() => window.axe.run());
        assert.deepEqual(violations.map(({ id, nodes }) => `${id}: ${nodes[0].target}`), []);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      });
  });
}
