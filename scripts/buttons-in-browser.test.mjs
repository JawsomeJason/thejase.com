import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { home } from "./in-browser.mjs";

const open = async (t, address = "/design-system/button/", engine = "chromium") => {
  const browser = await playwright[engine].launch(engine === "chromium" ? { args: ["--use-angle=metal"] } : {});
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1151, height: 1063 } });
  await page.goto(new URL(address, home).href);
  await page.waitForTimeout(700);
  return page;
};
const kind = (page, variant) => page.locator(`main .button[data-variant="${variant}"]:visible`).first();
const lookOf = (button) => button.evaluate((node) => { const { boxShadow, backgroundColor, backgroundImage } = getComputedStyle(node, "::before"); return [boxShadow, backgroundColor, backgroundImage].join(" | "); });
/** The shades of a button in the order of relief.css: the slopes in the east, the west, the south and the north, then the shade that it throws. */
const shadesOf = async (button) => [...(await lookOf(button)).split(" | ")[0].matchAll(/(\w+\([^)]*\)) (-?[\d.e-]+)px (-?[\d.e-]+)px ([\d.e-]+)px (-?[\d.e-]+)px( inset)?/g)]
  .map(([, color, x, y, blur, spread, inset]) => ({ x: Number(x), y: Number(y), blur: Number(blur), spread: Number(spread), isInside: Boolean(inset), alpha: Number(/\/ ([\d.e-]+)\)/.exec(color)?.[1] ?? /rgba\(.*, ([\d.e-]+)\)/.exec(color)?.[1] ?? 1) }))
  .slice(2);   // the first two are the glow and the shade of a plateau, and a button is plain
const middleOf = async (button) => { const { x, y, width, height } = await button.boundingBox(); return [x + width / 2, y + height / 2]; };
const hangLamp = async (page, x, y) => { await page.mouse.move(x + 25, y + 25); await page.mouse.move(x, y, { steps: 4 }); await page.waitForTimeout(1300); };

for (const engine of ["chromium", "firefox", "webkit"])
  test(`${engine}: the shade of a button grows with the distance of the mouse, and under the mouse no side is brighter`, async (t) => {
    const page = await open(t, undefined, engine), button = kind(page, "secondary"), [x, y] = await middleOf(button);
    const long = async (far) => { await hangLamp(page, x - far, y); const thrown = (await shadesOf(button))[4]; assert.ok(thrown.x > 0, `the shade does not point away from the mouse: ${JSON.stringify(thrown)}`); return thrown.x + thrown.spread + thrown.blur / 2; };
    const [near, middle, far] = [await long(100), await long(220), await long(500)];
    assert.ok(near < middle && middle < far && far > 3, `the shade is ${near}, ${middle} and ${far} px long`);
    await hangLamp(page, x, y);
    const [east, west, south, north, thrown] = await shadesOf(button), sides = [east, west, south, north].map(({ alpha }) => alpha);
    assert.ok(Math.hypot(thrown.x, thrown.y) < 0.2, `under the mouse the shade lies ${thrown.x}, ${thrown.y} px aside`);
    assert.ok(Math.abs(east.alpha - west.alpha) < 0.02 && Math.abs(south.alpha - north.alpha) < 0.02, `the four sides are ${sides}`);
  });

test("a quiet button is lit while it is under the mouse, and costs the lamp nothing before and after", async (t) => {
  const page = await open(t), quiet = kind(page, "tertiary"), [x, y] = await middleOf(quiet);
  const lit = () => page.locator(".button[data-variant='tertiary'][style*='--thejase-lamp-x']").count();
  await hangLamp(page, x, y + 300);
  assert.equal(await lit(), 0, "a quiet button at rest has a lamp");
  const rest = await lookOf(quiet);
  await hangLamp(page, x, y);
  assert.equal(await lit(), 1);
  assert.notEqual(await lookOf(quiet), rest, "nothing shows that the mouse is on it");
  await hangLamp(page, x, y + 300);
  assert.equal(await lit(), 0, "the lamp goes on with a button that the mouse has left");
  assert.equal(await lookOf(quiet), rest);
});

const OPTIONS = [["--thejase-paper-share", "0", "primary"], ["--thejase-lamp-fade-button", "1", "secondary"], ["--thejase-tertiary-rise", "0", "tertiary"], ["--thejase-tertiary-lit", "unlit", "tertiary"]];
test("each option of the buttons on the root changes the look of a button", async (t) => {
  const page = await open(t);
  for (const [name, value, variant] of OPTIONS) {
    const button = kind(page, variant), [x, y] = await middleOf(button);
    await hangLamp(page, x + (variant === "tertiary" ? 12 : 300), y);
    const before = await lookOf(button);
    await page.evaluate(([name, value]) => document.documentElement.style.setProperty(name, value), [name, value]);
    await page.waitForTimeout(500);
    assert.notEqual(await lookOf(button), before, `${name}: ${value} changes nothing`);
    await page.evaluate((name) => document.documentElement.style.removeProperty(name), name);
    await page.waitForTimeout(500);
    assert.equal(await lookOf(button), before, `${name} does not go back`);
  }
});

test("the fade of the lamp on the root changes the shade of the tiles", async (t) => {
  const page = await open(t, "/");
  await page.waitForSelector("[data-lamp]");
  await hangLamp(page, 200, 500);
  const drawing = async () => {
    await page.evaluate(() => dispatchEvent(new Event("look")));
    await page.waitForTimeout(400);
    return page.evaluate(() => {
      const from = document.querySelector("body > .relief-shade"), copy = Object.assign(document.createElement("canvas"), { width: 120, height: 80 }).getContext("2d");
      copy.drawImage(from, 0, 0, from.width, innerHeight * (from.width / from.offsetWidth), 0, 0, 120, 80);
      return copy.getImageData(0, 0, 120, 80).data.reduce((sum, part) => sum + part, 0);
    });
  };
  const strict = await drawing();
  await page.evaluate(() => document.documentElement.style.setProperty("--thejase-lamp-fade", "0"));
  assert.ok(Math.abs((await drawing()) - strict) > 1000, "the tiles look the same without a fade");
});

test("the ring of a focus covers no word beside it", async (t) => {
  const page = await open(t);
  const covered = await page.evaluate(() => [...document.querySelectorAll(".page-header :is(a, button)")].filter((one) => one.checkVisibility()).flatMap((control) => {
    control.focus({ focusVisible: true });
    const [box, style] = control.matches(".button") ? [(() => { const { left, top, right, bottom } = control.getBoundingClientRect(), own = getComputedStyle(control, "::before"); return { left: left + parseFloat(own.left), right: right - parseFloat(own.right), top: top + parseFloat(own.top), bottom: bottom - parseFloat(own.bottom) }; })(), getComputedStyle(control, "::before")] : [control.getBoundingClientRect(), getComputedStyle(control)];
    const out = Math.max(0, parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth)), ring = { left: box.left - out, right: box.right + out, top: box.top - out, bottom: box.bottom + out };
    const walk = document.createTreeWalker(document.querySelector(".page-header"), NodeFilter.SHOW_TEXT), words = [];
    for (let text; (text = walk.nextNode());) if (text.data.trim() && !control.contains(text)) { const range = document.createRange(); range.selectNodeContents(text); words.push([text.data.trim(), range.getBoundingClientRect()]); }
    /* The slash of a breadcrumb is ::before of the next part. */
    for (const part of document.querySelectorAll(".page-header .path [aria-current]")) { const left = part.getBoundingClientRect().left + parseFloat(getComputedStyle(part, "::before").marginLeft); words.push(["/", { left, right: left + 4, top: ring.top, bottom: ring.bottom }]); }
    return words.filter(([, word]) => word.right > ring.left && word.left < ring.right && word.bottom > ring.top && word.top < ring.bottom).map(([word]) => `the ring of "${control.textContent.trim()}" covers "${word}"`);
  }));
  assert.deepEqual(covered, []);
});
