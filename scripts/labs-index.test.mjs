import assert from "node:assert/strict";
import sharp from "sharp";
import { after, before, test } from "node:test";
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import axe from "axe-core";
import playwright from "playwright";
import { emptyBandsIn } from "./empty-bands.mjs";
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

    await t.test("a thing rises under the pointer", async () => {
      const page = await open("/labs/");
      const height = () => page.locator("[data-thing=thermostat] > .sticker").evaluate((sticker) => Number(getComputedStyle(sticker).getPropertyValue("--thejase-relief-now")));
      const rest = await height();
      await page.locator("[data-thing=thermostat] .thermostat").hover();
      await page.waitForTimeout(400);
      assert.ok((await height()) > rest);
    });

    await t.test("the gray ground reaches both sides of a very wide window", async () => {
      const page = await open("/labs/", { viewport: { width: 3078, height: 1324 }, reducedMotion: "reduce" });
      /* The light and the threads of the paper differ from place to place, and this is about the ground under them. */
      await page.addStyleTag({ content: ":root { --thejase-paper-light: none !important; --thejase-paper-grain: none !important }" });
      const shot = async (x) => (await sharp(await page.screenshot({ clip: { x, y: 600, width: 8, height: 8 } })).stats()).channels.map(({ mean }) => mean);
      const [left, inside, right] = [await shot(4), await shot(450), await shot(3066)];
      for (const side of [left, right]) assert.ok(side.every((mean, at) => Math.abs(mean - inside[at]) <= 1), `it is cut off: ${side} beside ${inside}`);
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

test("no page of a small thing has an empty band that is higher than the largest space of the site", async (t) => {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const names = readdirSync(`${DIST}labs`, { withFileTypes: true }).filter((entry) => entry.isDirectory() && entry.name !== "live-chat").map(({ name }) => name);
  const faults = [];
  for (const [width, height] of [[1151, 1063], [1512, 950], [412, 900]]) {
    const context = await browser.newContext({ viewport: { width, height } }), page = await context.newPage();
    await stayHome(context);
    for (const name of names) {
      await page.goto(`${site.origin}/labs/${name}/`);
      const most = await page.evaluate(() => { const probe = document.body.appendChild(Object.assign(document.createElement("i"), { style: "display:block;block-size:var(--thejase-spacing-chapter)" })), { height } = probe.getBoundingClientRect(); probe.remove(); return height; });
      /* This thing keeps room for the answers, so that the page does not jump. It is looked at with three answers in it. */
      if (name === "answer-questions") {
        await page.locator(".answer-question").first().click();
        for (const answer of ["Yes, at seven, and I bring a friend who cooks", "I can, it is in the car already", "She does, but no shellfish please"]) {
          await page.keyboard.insertText(answer);
          if (!answer.startsWith("She")) await page.keyboard.press("Enter");
          await page.waitForTimeout(400);
        }
      }
      for (const band of await page.evaluate(emptyBandsIn, most + 1)) faults.push(`${name} at ${width}: ${band}`);
    }
    await context.close();
  }
  assert.deepEqual(faults, []);
});

test("the button of the lesson stands in line with the frames below it", async (t) => {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  for (const [width, height] of [[1151, 1063], [1512, 950], [412, 900]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`${site.origin}/labs/raised-button/`);
    const edges = await page.locator(".stage > .lamp-scene, .lesson-step:not(#limits) iframe").evaluateAll((all) => all.map((one) => { const { left, right } = one.getBoundingClientRect(); return `${left.toFixed(0)} to ${right.toFixed(0)}`; }));
    assert.equal(edges.length, 7);
    assert.equal(new Set(edges).size, 1, `at ${width} they stand at ${[...new Set(edges)].join(" and ")}`);
    await page.close();
  }
});
