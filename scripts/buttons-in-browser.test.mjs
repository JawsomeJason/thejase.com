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
const shadesOf = async (button) => [...(await lookOf(button)).split(" | ")[0].matchAll(/(\w+\([^)]*\)) (-?[\d.e-]+)px (-?[\d.e-]+)px ([\d.e-]+)px (-?[\d.e-]+)px( inset)?/g)]
  .map(([, color, x, y, blur, spread, inset]) => ({ x: Number(x), y: Number(y), blur: Number(blur), spread: Number(spread), isInside: Boolean(inset), alpha: Number(/\/ ([\d.e-]+)\)/.exec(color)?.[1] ?? /rgba\(.*, ([\d.e-]+)\)/.exec(color)?.[1] ?? 1) }))
  .slice(2);   // the first two are the glow and the shade of a plateau, and a button is plain
const middleOf = async (button) => { const { x, y, width, height } = await button.boundingBox(); return [x + width / 2, y + height / 2]; };
const moveTo = async (page, x, y) => { await page.mouse.move(x + 25, y + 25); await page.mouse.move(x, y, { steps: 4 }); await page.waitForTimeout(1300); };

for (const engine of ["chromium", "firefox", "webkit"])
  test(`${engine}: a button throws its shade away from the mouse, longer when the mouse is farther away, and none to a side under the mouse`, async (t) => {
    const page = await open(t, undefined, engine), button = kind(page, "secondary"), [x, y] = await middleOf(button);
    const thrown = async (right, down) => { await moveTo(page, x + right, y + down); return (await shadesOf(button)).at(-1); };
    const [near, far] = [await thrown(-60, 0), await thrown(-400, 0)];
    assert.ok(far.x > near.x && near.x >= 0 && far.x > 3, `the shade lies ${near.x} px aside with the mouse beside it, and ${far.x} px with the mouse far away`);
    const under = await thrown(0, 0);
    assert.ok(Math.hypot(under.x, under.y) < 0.6, `under the mouse the shade lies ${under.x}, ${under.y} px aside`);
    for (const [right, down] of [[300, 0], [0, 300], [-250, -250], [250, -250]]) {
      const { x: east, y: south } = await thrown(right, down), off = ((((Math.atan2(south, east) - Math.atan2(-down, -right)) * 180) / Math.PI + 540) % 360) - 180;
      assert.ok(Math.abs(off) < 4, `with the mouse at ${right}, ${down} the shade is ${off.toFixed(1)} degrees off`);
    }
  });

test("a quiet button lies in the paper, and rises while the mouse is on it", async (t) => {
  const page = await open(t), quiet = kind(page, "tertiary"), [x, y] = await middleOf(quiet);
  const strongest = async () => Math.max(...(await shadesOf(quiet)).map(({ alpha }) => alpha));
  await moveTo(page, x, y + 300);
  assert.equal(await strongest(), 0, "a quiet button at rest has a shade");
  await moveTo(page, x, y);
  assert.ok(await strongest() > 0.05, "nothing shows that the mouse is on it");
  await moveTo(page, x, y + 300);
  assert.equal(await strongest(), 0, "the shade stays on a button that the mouse has left");
});

const OPTIONS = [["--thejase-paper-share", "0", "primary"], ["--thejase-dome-height", "2", "secondary"], ["--thejase-dome-strength", "1", "secondary"], ["--thejase-shape-button", "plateau", "secondary"], ["--thejase-tertiary-rise", "0", "tertiary"]];
test("each option of the buttons on the root changes the look of a button", async (t) => {
  const page = await open(t);
  for (const [name, value, variant] of OPTIONS) {
    const button = kind(page, variant), [x, y] = await middleOf(button);
    await moveTo(page, x + (variant === "tertiary" ? 12 : 300), y);
    const before = await lookOf(button);
    await page.evaluate(([name, value]) => document.documentElement.style.setProperty(name, value), [name, value]);
    await page.waitForTimeout(500);
    assert.notEqual(await lookOf(button), before, `${name}: ${value} changes nothing`);
    await page.evaluate((name) => document.documentElement.style.removeProperty(name), name);
    await page.waitForTimeout(500);
    assert.equal(await lookOf(button), before, `${name} does not go back`);
  }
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
