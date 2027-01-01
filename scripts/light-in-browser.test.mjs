import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import sharp from "sharp";
import { home } from "./in-browser.mjs";

const SCALE = 4, GROUNDS = { paper: ["#f1f0ef", "#161616"], "Humu orange": ["#fb5607", "#000"], "a company blue": ["#172d93", "#fff"] };

/** Buttons on plain grounds: without the grain and the warm light every dot is only the light. */
const open = async (browser, planted = "") => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: SCALE });
  await page.goto(new URL("/contact/", home).href);
  await page.evaluate(([grounds, planted]) => {
    document.head.insertAdjacentHTML("beforeend", `<style>:root { --thejase-paper-grain: none !important; --thejase-paper-light: none !important } .bench { position: fixed; z-index: 99; inset: 0; display: grid } .bench > div { display: flex; gap: 130px; align-items: center; justify-content: center; background: var(--thejase-color-brand) } ${planted}</style>`);
    document.body.insertAdjacentHTML("beforeend", `<div class="bench">${Object.entries(grounds).map(([name, [color, ink]]) => `<div data-ground="${name}" style="--thejase-color-brand:${color};--thejase-color-on-brand:${ink}">${["primary", "secondary", "tertiary"].map((role) => `<button type="button" class="button" data-variant="${role}"></button>`).join("")}</div>`).join("")}</div>`);
    for (const button of document.querySelectorAll(".bench .button")) button.style.inlineSize = "110px";
  }, [GROUNDS, planted]);
  await page.waitForTimeout(700);
  return page;
};

/* On 31 December 2026 the owner tried a darker, a richer, a paper and an inverted hover color on five backgrounds, and chose: "Lighting only all around". Ask him before a button gets a hover color, an underline or an outline. dome-in-browser.test.mjs holds the light itself and the edge. */
test("a hover changes the lighting of a button and no color", async (t) => {
  const browser = await playwright.chromium.launch({ args: ["--use-angle=metal"] });
  t.after(() => browser.close());
  const page = await open(browser), faults = [];
  const dotAt = async (x, y) => [...(await sharp(await page.screenshot({ clip: { x, y, width: 1, height: 1 } })).removeAlpha().raw().toBuffer()).subarray(0, 3)];
  for (const ground of Object.keys(GROUNDS)) for (const role of ["secondary", "tertiary"]) {
    const button = page.locator(`[data-ground="${ground}"] [data-variant="${role}"]`), { x, y, width, height } = await button.boundingBox(), middle = [x + width / 2, y + height / 2];
    await page.mouse.move(2, 2);
    await page.waitForTimeout(500);
    const rest = await dotAt(...middle), line = () => button.evaluate((node) => ["", "::before"].map((part) => { const { textDecorationLine, outlineStyle, color } = getComputedStyle(node, part); return [textDecorationLine, outlineStyle, color]; }).join()), plain = await line();
    await page.mouse.move(middle[0], middle[1] + 5);
    await page.mouse.move(...middle, { steps: 3 });
    await page.waitForTimeout(1100);
    const hovered = await dotAt(...middle);
    if (hovered.some((part, at) => Math.abs(part - rest[at]) > 2) || (await line()) !== plain) faults.push(`${role} on ${ground}: its color goes from ${rest} to ${hovered} on hover, or it gets a line`);
  }
  assert.deepEqual(faults, []);
});
