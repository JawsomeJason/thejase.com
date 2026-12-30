import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { home } from "./in-browser.mjs";

const APART = 8;
const MARGIN_OF_ICON = 1 / 6;
const WIDTHS = [...new Set([...Array.from({ length: 41 }, (_, at) => 320 + 40 * at), 375, 390, 393, 412, 430, 744, 760, 761, 768, 820, 1366, 1512])];

const distances = (margin) => [...document.querySelectorAll(".tile[data-brand]")].map((tile) => {
  const logo = tile.querySelector(".company-logo").getBoundingClientRect();
  const arrow = tile.querySelector(".leads");
  const [part, box] = [arrow.getBoundingClientRect(), tile.getBoundingClientRect()];
  const air = part.width * margin;
  const [aside, above] = [Math.max(part.left + air - logo.right, logo.left - part.right + air), Math.max(logo.top - part.bottom + air, part.top + air - logo.bottom)];
  const isIn = part.right - air < box.right - 3 && part.top + air > box.top + 3;
  return { company: tile.dataset.brand, apart: aside > 0 && above > 0 ? Math.hypot(aside, above) : Math.max(aside, above), size: part.width * 2 / 3, isIn };
});

for (const [engine, text] of [["chromium", 100], ["chromium", 200], ["webkit", 100]]) test(`${engine}, text at ${text} percent: the arrow of every tile stays ${APART}px from its logo`, async () => {
  const browser = await playwright[engine].launch(engine === "chromium" ? { args: ["--disable-3d-apis"] } : {});
  try {
    const page = await browser.newPage();
    await page.goto(home);
    if (text !== 100) await page.addStyleTag({ content: `html { font-size: ${text}% !important }` });
    const wrong = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const found = await page.evaluate(distances, MARGIN_OF_ICON);
      assert.equal(found.length, 15);
      for (const { company, apart, size, isIn } of found) if (apart < APART - 0.1 || size < 8 || !isIn) wrong.push(`${company} at ${width}px: ${apart.toFixed(1)}px apart, ${size.toFixed(1)}px large${isIn ? "" : ", at the edge"}`);
    }
    assert.deepEqual(wrong, []);
  } finally {
    await browser.close();
  }
});
