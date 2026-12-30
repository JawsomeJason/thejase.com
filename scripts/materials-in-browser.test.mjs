import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import sharp from "sharp";
import { home } from "./in-browser.mjs";

const AWAY = { x: 24, y: 12 };
const ROOM = 30;
const luminance = (r, g, b) => [r, g, b].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
/** Four dots become one, because a browser may lay a part that scrolls half a dot aside. */
const rawOf = async (picture) => {
  const { width } = await sharp(picture).metadata();
  return sharp(picture).resize(Math.round(width / 4)).removeAlpha().raw().toBuffer();
};

async function open(browser, reducedMotion) {
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, reducedMotion });
  await page.goto(home);
  await page.waitForTimeout(1200);
  return page;
}

test("a thing on the table and its wall move as one body", async () => {
  const browser = await playwright.chromium.launch();
  const page = await open(browser, "reduce");
  const apart = [];
  for (const thing of await page.locator("[data-thing] > .sticker").all()) {
    await thing.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const name = await thing.evaluate((node) => node.parentElement.dataset.thing);
    await page.addStyleTag({ content: "[data-thing] > .name, .table > h2 { visibility: hidden }" });
    await page.mouse.move(2, 2);
    await page.waitForTimeout(250);
    const box = await thing.boundingBox();
    const seen = async (by) => rawOf(await page.screenshot({ clip: { x: Math.round(box.x) - ROOM + by.x, y: Math.round(box.y) - ROOM + by.y, width: Math.round(box.width) + 2 * ROOM - AWAY.x, height: Math.round(box.height) + 2 * ROOM - AWAY.y } }));
    const before = await seen({ x: 0, y: 0 });
    await thing.evaluate((node, { x, y }) => { node.style.translate = `${x}px ${y}px`; }, AWAY);
    await page.waitForTimeout(150);
    const after = await seen(AWAY);
    await thing.evaluate((node) => { node.style.translate = ""; });
    const other = before.reduce((count, value, i) => count + (Math.abs(value - after[i]) > 12), 0) / before.length;
    if (other > 0.01) apart.push(`${name}: ${(100 * other).toFixed(1)} percent of its picture stays behind`);
  }
  await browser.close();
  assert.deepEqual(apart, []);
});

test("nothing that is formed changes its place under the pointer or under a press", async () => {
  const browser = await playwright.chromium.launch();
  const page = await open(browser, "no-preference");
  const moved = [];
  for (const thing of await page.locator(":is([data-thing] > .sticker, .wall .tile[data-brand])").all()) {
    await thing.scrollIntoViewIfNeeded();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(260);
    const at = () => thing.evaluate((node) => { const part = node.querySelector(":scope > :is(button, a, div)") ?? node; const { x, y, width } = part.getBoundingClientRect(); return [x, y, width]; });
    const rest = await at();
    const { x, y, width, height } = await thing.boundingBox();
    await page.mouse.move(x + width * 0.3, y + height * 0.3);
    await page.waitForTimeout(260);
    const over = await at();
    if (over.some((value, i) => Math.abs(value - rest[i]) > 1)) moved.push(await thing.evaluate((node) => node.dataset.brand ?? node.parentElement.dataset.thing));
  }
  await browser.close();
  assert.deepEqual(moved, []);
});

test("each part of the foil word keeps 3 to 1 against the paper, wherever the pointer is, and it stays text", async () => {
  const browser = await playwright.chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 });
  await page.goto(home);
  const word = page.locator("h1 .foiled");
  const paper = luminance(...(await page.evaluate(() => getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number))));
  let least = 99;
  for (let x = 0; x <= 4; x++)
    for (let y = 0; y <= 3; y++) {
      await page.mouse.move(6 + x * 375, 6 + y * 320);
      await page.waitForTimeout(40);
      const { data, info } = await sharp(await word.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const ink = new Float32Array(info.width * info.height).map((_, i) => luminance(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]));
      /* The middle of a stem: all points round it are dark too, and those beside it are alike, so that no smoothed edge counts. */
      const near = [3, -3, 3 * info.width, -3 * info.width];
      for (let i = 3 * info.width + 3; i < ink.length - 3 * info.width - 3; i += 3)
        if (ink[i] < paper * 0.5 && near.every((step) => ink[i + step] < paper * 0.5) && [1, -1, info.width, -info.width].every((step) => Math.abs(ink[i + step] - ink[i]) < 0.03)) least = Math.min(least, (paper + 0.05) / (ink[i] + 0.05));
    }
  assert.equal(await word.evaluate((node) => { getSelection().selectAllChildren(node); return getSelection().toString(); }), "want");
  await browser.close();
  assert.ok(least >= 3, `the palest part has ${least.toFixed(2)} to 1`);
  console.log(`palest part of the foil word: ${least.toFixed(2)} to 1`);
});

test("no page can be moved sideways, though a foot may lie past the edge of the window", async () => {
  const browser = await playwright.chromium.launch();
  const wide = [];
  for (const width of [320, 412, 756])
    for (const at of ["/", "/contact/", "/kickstarter/", "/labs/", "/design-system/materials/"]) {
      const page = await browser.newPage({ viewport: { width, height: 700 } });
      await page.goto(new URL(at, home).href);
      await page.waitForTimeout(500);
      if (await page.evaluate(() => { scrollTo(80, 0); return scrollX; })) wide.push(`${at} at ${width}`);
      await page.close();
    }
  await browser.close();
  assert.deepEqual(wide, []);
});

test("a button with the focus shows a ring that stands out from the page and from its line at rest", async () => {
  const browser = await playwright.chromium.launch();
  const faint = [];
  for (const [way, options] of Object.entries({ usual: {}, "more contrast": { contrast: "more" }, "forced colors": { forcedColors: "active" } })) {
    const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, ...options });
    await page.goto(new URL("/contact/", home).href);
    await page.keyboard.press("Tab");
    for (const button of await page.locator(".button:visible:has(> .formed)").all()) {
      const line = () => button.locator("> .formed").evaluate((node) => { const s = getComputedStyle(node); return { width: s.outlineStyle === "none" ? 0 : parseFloat(s.outlineWidth), color: s.outlineColor, page: getComputedStyle(document.body).backgroundColor }; });
      const rest = await line();
      await button.focus();
      const ring = await line();
      const [light, dark] = [ring.color, ring.page].map((color) => luminance(...color.match(/[\d.]+/g).map(Number)) + 0.05).sort((a, b) => b - a);
      if (light / dark < 3 || ring.width < 2 || ring.width <= rest.width) faint.push(`${(await button.textContent()).trim()}, ${way}: ${ring.width} px, ${(light / dark).toFixed(1)} to 1`);
      await button.blur();
    }
    await page.close();
  }
  await browser.close();
  assert.deepEqual(faint, []);
});

test("the sheet comes when forced colors go, and it gets the dots of a sharper screen", async (t) => {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, forcedColors: "active" });
  await page.goto(new URL("/contact/", home).href);
  await page.waitForTimeout(600);
  assert.equal(await page.locator(".formed-sheet").count(), 0);
  await page.emulateMedia({ forcedColors: "none" });
  const sheet = page.locator("form .button .formed-sheet");
  await sheet.waitFor({ state: "attached", timeout: 5000 });
  const dots = () => sheet.evaluate((node) => Math.round(node.width / node.offsetWidth));
  assert.equal(await dots(), 1);
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setDeviceMetricsOverride", { width: 1000, height: 700, deviceScaleFactor: 2, mobile: false });
  await page.waitForTimeout(400);
  assert.equal(await dots(), 2);
});
