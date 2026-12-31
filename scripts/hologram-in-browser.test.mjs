import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { home } from "./in-browser.mjs";

const SIZES = [{ width: 412, height: 860 }, { width: 1512, height: 900 }];
const labs = () => new URL("/labs/hologram/", home).href;
const withCard = { args: ["--use-angle=metal"] };
/** Headless Chromium draws on the processor unless it is told to use the graphics card, and then a word keeps its still flashes. */
const believes = () => {
  const read = WebGL2RenderingContext.prototype.getParameter;
  WebGL2RenderingContext.prototype.getParameter = function (name) { return name === 0x9246 || name === 0x1f01 ? "a graphics card" : read.call(this, name); };
};

const look = (page) => page.evaluate(() => {
  const word = document.querySelector(".word-ink"), canvas = word.querySelector("canvas"), box = word.getBoundingClientRect(), over = canvas.getBoundingClientRect();
  return { text: word.textContent, canvases: word.querySelectorAll("canvas").length, isWide: document.documentElement.scrollWidth > innerWidth, middleOff: Math.abs(box.x + box.width / 2 - over.x - over.width / 2), isInside: box.left >= 0 && box.right <= innerWidth + 1, width: canvas.width, height: canvas.height, wide: over.width };
});

test("the word on the home page has one canvas of its own size, and follows the size of the window", async (t) => {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: SIZES[1], deviceScaleFactor: 2 });
  await page.addInitScript(believes);
  await page.goto(home);
  await page.waitForSelector(".word-ink:has(canvas)");
  const before = await look(page);
  await page.waitForTimeout(700);
  assert.deepEqual(await look(page), before, "it changes while nothing happens");
  assert.equal(before.canvases, 1);
  assert.ok(before.width <= 2 * before.wide + 2, `${before.width} px for ${before.wide} px on the page`);
  await page.setViewportSize(SIZES[0]);
  await page.waitForTimeout(300);
  const after = await look(page);
  assert.ok(after.width < before.width / 1.5 && after.middleOff < 1, "the canvas keeps the size of the large window");
});

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: somebody types a word, and it stays on its line under its hologram`, async (t) => {
    const browser = await playwright[engine].launch(engine === "chromium" ? withCard : {});
    t.after(() => browser.close());
    for (const viewport of SIZES) {
      const page = await browser.newPage({ viewport });
      const wrong = [];
      page.on("pageerror", ({ message }) => wrong.push(message));
      await page.addInitScript(believes);
      await page.goto(labs());
      await page.waitForSelector(".word-ink:has(canvas)");
      const field = page.getByRole("textbox", { name: "Your word" });
      for (const text of ["i", "Featherstonehaugh Ltd", "🫖 Tea time", "مرحبا", ""]) {
        await field.press("ControlOrMeta+a");
        await page.keyboard.press("Backspace");
        if (text) await page.keyboard.insertText(text);
        await page.keyboard.press("Enter");
        const settled = (now) => now.text.trim() === text && !now.isWide && now.isInside && now.middleOff < 1;
        let now = await look(page);
        for (const end = Date.now() + 5000; !settled(now) && Date.now() < end; now = await look(page)) await page.waitForTimeout(50);
        assert.equal(now.text.trim(), text, `${viewport.width}: ${JSON.stringify(text)}`);
        assert.equal(now.canvases, 1);
        assert.ok(!now.isWide && now.isInside && now.middleOff < 1, `${viewport.width}, "${text}": ${JSON.stringify(now)}`);
      }
      assert.deepEqual(wrong, []);
      await page.close();
    }
  });

test("letters that get another font later keep their hologram, and nothing tells the page about it", async (t) => {
  const browser = await playwright.chromium.launch(withCard);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: SIZES[1] });
  await page.goto(labs());
  await page.waitForSelector(".word-ink:has(canvas)");
  const before = await look(page);
  await page.evaluate(() => { document.querySelector(".word-ink").style.fontFamily = "monospace"; });
  await page.waitForTimeout(200);
  const after = await look(page);
  assert.ok(Math.abs(after.wide - before.wide) > 5, "the other font is as wide as the first one, so this proves nothing");
  assert.ok(after.middleOff < 1 && Math.abs(after.width - after.wide) < 2, JSON.stringify(after));
});

test("in a grid the hologram lies on the letters too", async (t) => {
  const browser = await playwright.chromium.launch(withCard);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: SIZES[1] });
  await page.goto(labs());
  await page.waitForSelector(".word-ink:has(canvas)");
  const middles = () => page.evaluate(() => {
    const letters = document.createRange();
    letters.selectNodeContents(document.querySelector(".word-ink [role=textbox]"));
    return [letters, document.querySelector(".word-ink canvas")].map((one) => one.getBoundingClientRect()).map(({ top, height }) => top + height / 2);
  });
  for (const display of ["block", "grid", "flex"]) {
    await page.evaluate((display) => { document.querySelector(".hologram-line").style.display = display; dispatchEvent(new Event("resize")); }, display);
    await page.waitForTimeout(200);
    const [letters, canvas] = await middles();
    assert.ok(Math.abs(letters - canvas) < 1, `${display}: ${letters} and ${canvas}`);
  }
});

test("on a word that is turned the hologram has the same size as on a straight one", async (t) => {
  const browser = await playwright.chromium.launch(withCard);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: SIZES[1] });
  await page.goto(labs());
  await page.waitForSelector(".word-ink:has(canvas)");
  const sizeAt = async (rotate) => {
    await page.evaluate((rotate) => { document.querySelector(".hologram-line").style.rotate = rotate; dispatchEvent(new Event("resize")); }, rotate);
    await page.waitForTimeout(200);
    return page.locator(".word-ink canvas").evaluate(({ style }) => [style.top, style.left, style.width, style.height]);
  };
  assert.deepEqual(await sizeAt("8deg"), await sizeAt("0deg"));
});

test("without a graphics card and in forced colors the word is still there to read", async (t) => {
  const browser = await playwright.chromium.launch({ args: ["--disable-3d-apis"] });
  t.after(() => browser.close());
  for (const forcedColors of ["none", "active"]) {
    const page = await browser.newPage({ viewport: SIZES[1], forcedColors });
    await page.goto(labs());
    await page.waitForTimeout(300);
    const { canvases, fill, background } = await page.evaluate(() => {
      const word = document.querySelector(".word-ink"), { webkitTextFillColor: fill, backgroundImage: background } = getComputedStyle(word);
      return { canvases: word.querySelectorAll("canvas").length, fill, background };
    });
    assert.equal(canvases, 0);
    if (forcedColors === "active") assert.ok(background === "none" && !fill.endsWith(", 0)"), `${background} ${fill}`);
    else assert.match(background, /^linear-gradient/);
    await page.close();
  }
});

test("the Foil card has the foil of a tile: the same recipe gives the same hues for the same color", async (t) => {
  const browser = await playwright.chromium.launch({ args: ["--disable-3d-apis"] });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: SIZES[1] });
  const foilOf = (selector, letters) => page.evaluate(([selector, letters]) => {
    const light = "--thejase-light-x: 0.2; --thejase-light-y: -0.3";
    const paint = document.querySelector(selector), ink = document.querySelector(letters);
    paint.style.cssText += `--thejase-surface: #1d3a8a; --thejase-finish-ground: #1d3a8a; ${light}`;
    ink.style.cssText += light;
    return { hues: getComputedStyle(paint, "::before").backgroundImage.match(/(?<!repeating-)linear-gradient\(.*/)?.[0], letters: getComputedStyle(ink).backgroundImage };
  }, [selector, letters]);
  await page.goto(new URL("/labs/foil/", home).href);
  await page.waitForTimeout(1000);
  const card = await foilOf(".foil-card", ".foil-card .word-ink");
  await page.goto(home);
  const tile = await foilOf(".tile .shine", ".foil-card .word-ink");
  assert.ok(card.hues, "the card has no foil");
  assert.deepEqual(card, tile);
  assert.notEqual(card.letters, "none");
});

test("the light on the Foil card reaches the letters of its amount", async (t) => {
  const browser = await playwright.chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: SIZES[1], reducedMotion: "reduce" });
  await page.goto(new URL("/labs/foil/", home).href);
  const huesAt = (x) => page.evaluate((x) => { document.querySelector(".foil-card").style.setProperty("--thejase-light-x", x); return getComputedStyle(document.querySelector(".foil-card .word-ink")).backgroundImage; }, x);
  assert.notEqual(await huesAt(-0.5), await huesAt(0.5));
});
