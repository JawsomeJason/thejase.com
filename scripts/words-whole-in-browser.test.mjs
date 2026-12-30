import assert from "node:assert/strict";
import { globSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { chromium } from "playwright";
import { serve } from "./serve.mjs";
import { stayHome } from "./in-browser.mjs";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const WIDTHS = Array.from({ length: 41 }, (_, step) => 320 + 40 * step).concat(1151);
let site, browser;
before(async () => { site = await serve(DIST); browser = await chromium.launch(); });
after(async () => { await browser.close(); await site.close(); });

const headingWordsOnSeveralLines = () => [...document.querySelectorAll("h1, h2")].flatMap((heading) => {
  const isForScreenReaders = heading.getBoundingClientRect().width <= 1;
  if (isForScreenReaders || !heading.checkVisibility()) return [];
  const texts = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT), found = [];
  while (texts.nextNode()) for (const { 0: word, index } of texts.currentNode.data.matchAll(/[^\s\u00ad\u200b-]+/g)) {
    const range = document.createRange();
    range.setStart(texts.currentNode, index);
    range.setEnd(texts.currentNode, index + word.length);
    const lines = [...range.getClientRects()].filter(({ width }) => width > 0);
    if (lines.some(({ top }) => top - lines[0].top > 2)) found.push(word);
  }
  return found;
});

test("each word of each heading stands on one line, on every page from 320 to 1920 px", async () => {
  const pages = globSync("**/index.html", { cwd: DIST }).map((file) => `/${file.slice(0, -"index.html".length)}`);
  const faults = new Map();
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await stayHome(page);
    while (pages.length) {
      const address = pages.pop();
      await page.goto(site.origin + address, { waitUntil: "domcontentloaded" });
      await page.evaluate(() => document.fonts.ready);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        for (const word of await page.evaluate(headingWordsOnSeveralLines)) faults.set(`${address} ${word}`, [...(faults.get(`${address} ${word}`) ?? []), width]);
      }
    }
  }));
  assert.deepEqual([...faults].map(([word, widths]) => `${word} breaks at ${widths.join(", ")}`).toSorted(), []);
});

test("the check itself sees a word that breaks, and lets a hyphen break", async () => {
  const page = await browser.newPage();
  await page.setContent('<h1 style="width:3ch;overflow-wrap:anywhere">Thermostat</h1><h2 style="width:5ch">Next-page</h2>');
  assert.deepEqual(await page.evaluate(headingWordsOnSeveralLines), ["Thermostat"]);
});
