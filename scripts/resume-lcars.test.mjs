import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import axe from "axe-core";
import playwright from "playwright";

const DIST = path.join(import.meta.dirname, "../dist");
const PDF_WORDS = JSON.parse(readFileSync(path.join(import.meta.dirname, "resume-lcars.places.json"), "utf8"));
const LETTER = 612;
const NATURAL = 1224;
const MOST = 0.5;

async function open(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.route("http://site/**", (route) => {
    const { pathname } = new URL(route.request().url());
    return route.fulfill({ path: path.join(DIST, pathname, pathname.endsWith("/") ? "index.html" : "") });
  });
  await page.goto("http://site/resume-lcars/");
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** An empty box beside a word stands on its baseline at a fraction of a pixel. WebKit rounds the box of a range. */
const wordsOf = (page) => page.evaluate((scale) => {
  const words = [];
  const place = (text, at) => {
    const box = document.createElement("span");
    box.style.cssText = "display:inline-block;inline-size:0;block-size:0";
    const range = document.createRange();
    range.setStart(text, at);
    range.insertNode(box);
    const { left, bottom } = box.getBoundingClientRect();
    const parent = box.parentNode;
    box.remove();
    parent.normalize();
    return [left * scale, bottom * scale];
  };
  for (const parent of document.querySelectorAll("main *")) {
    const { textTransform, letterSpacing } = getComputedStyle(parent);
    for (let at = 0; at < parent.childNodes.length; at++) {
      if (parent.childNodes[at].nodeType !== Node.TEXT_NODE) continue;
      for (const { 0: word, index } of [...parent.childNodes[at].data.matchAll(/\S+/g)]) {
        const [left, baseline] = place(parent.childNodes[at], index);
        const [right] = place(parent.childNodes[at], index + word.length);
        words.push([textTransform === "uppercase" ? word.toUpperCase() : word, left, right - (parseFloat(letterSpacing) || 0) * scale, baseline]);
      }
    }
  }
  return words;
}, LETTER / NATURAL);

for (const engine of ["chromium", "webkit", "firefox"]) {
  test(`the LCARS resume in ${engine}`, async (t) => {
    // Linux moves letters to whole pixels without this switch.
    const browser = await playwright[engine].launch({ args: engine === "chromium" ? ["--font-render-hinting=none"] : [] });
    t.after(() => browser.close());

    await t.test("every word stands where it stands in the PDF", async () => {
      const words = await wordsOf(await open(browser, NATURAL));
      const away = [];
      for (const [text, left, right, baseline] of PDF_WORDS) {
        const place = [left, right, baseline];
        const distance = (word) => Math.max(...place.map((value, side) => Math.abs(word[side + 1] - value)));
        const [nearest] = words.filter(([other]) => other === text).sort((a, b) => distance(a) - distance(b));
        if (!nearest || distance(nearest) > MOST) away.push(`${text} at ${place}: ${nearest?.slice(1).map((value) => value.toFixed(2)) ?? "missing"}`);
      }
      assert.deepEqual(away, []);
    });

    await t.test("no window is too narrow for it", async () => {
      for (const width of [320, 390, 703, 704, 959, 960]) {
        const page = await open(browser, width);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} px scrolls sideways`);
      }
    });

    await t.test("axe finds no fault", async () => {
      for (const width of [390, NATURAL]) {
        const page = await open(browser, width);
        await page.evaluate(axe.source);
        const { violations } = await page.evaluate(() => axe.run());
        assert.deepEqual(violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target}`)), []);
      }
    });

    await t.test("a block at the side and a logo are links in every corner", async () => {
      for (const width of [390, NATURAL]) {
        const page = await open(browser, width);
        const wrong = await page.locator(".jobs h3:has(a), .contact div:has(a), .networks li").evaluateAll((blocks) => blocks.flatMap((block) => {
          block.scrollIntoView({ block: "center" });
          const { left, top, right, bottom } = block.getBoundingClientRect();
          return [[left + 2, bottom - 2], [right - 2, bottom - 2], [left + 2, top + 2], [right - 2, top + 2]]
            .filter(([x, y]) => document.elementFromPoint(x, y)?.closest("a") !== block.querySelector("a"))
            .map(() => block.textContent);
        }));
        assert.deepEqual(wrong, []);
      }
    });
  });
}

test("the LCARS resume prints on one letter page", async (t) => {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const file = (await (await open(browser, NATURAL)).pdf({ preferCSSPageSize: true, printBackground: true })).toString("latin1");
  assert.equal(file.match(/\/Type\s*\/Page\b/g).length, 1);
  assert.match(file, /\/MediaBox\s*\[0 0 612 792\]/);
});
