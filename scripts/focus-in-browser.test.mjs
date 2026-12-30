import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import { stayHome } from "./in-browser.mjs";
import { serve } from "./serve.mjs";

const CONTROLS = "input:not([tabindex='-1']), textarea, select, summary, button:not([tabindex='-1']), a, ol[tabindex]";
let site;
before(async () => { site = await serve(process.env.DIST ?? fileURLToPath(new URL("../dist/", import.meta.url))); });
after(() => site.close());

/** How many points of a sticker look different without the focus, and how many of them by 3 to 1. */
async function ringOf(page, at) {
  const sticker = page.locator(".table .sticker").nth(at);
  const { x, y, width, height } = await sticker.boundingBox();
  const { width: right, height: foot } = page.viewportSize();
  const clip = { x: Math.max(0, x - 10), y: Math.max(0, y - 10), width: 0, height: 0 };
  clip.width = Math.min(right, x + width + 10) - clip.x;
  clip.height = Math.min(foot, y + height + 10) - clip.y;
  const once = async () => (await page.screenshot({ clip, animations: "disabled", caret: "hide" })).toString("base64");
  // Some things still answer the press, so wait for a picture that stands still.
  const shot = async () => {
    let last = await once();
    for (let tries = 0; tries < 20; tries++) {
      await page.waitForTimeout(60);
      const next = await once();
      if (next === last) return next;
      last = next;
    }
    return last;
  };
  // Selected text is no ring.
  await page.evaluate(() => { const at = document.activeElement; if (at.matches("textarea, input:not([type=range], [type=radio], [type=checkbox])")) at.setSelectionRange(0, 0); });
  const focused = await shot();
  await page.evaluate(() => { globalThis.lastFocus = document.activeElement; document.activeElement.blur(); });
  const without = await shot();
  await page.evaluate(() => globalThis.lastFocus.focus({ preventScroll: true }));
  return page.evaluate(async (pictures) => {
    const [a, b] = await Promise.all(pictures.map(async (picture) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${picture}`)).blob());
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
      context.drawImage(bitmap, 0, 0);
      return context.getImageData(0, 0, bitmap.width, bitmap.height).data;
    }));
    const part = (value) => (value <= 10 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4);
    const light = (data, i) => 0.2126 * part(data[i]) + 0.7152 * part(data[i + 1]) + 0.0722 * part(data[i + 2]);
    let changed = 0, strong = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) < 24) continue;
      changed++;
      const [low, high] = [light(a, i), light(b, i)].sort((one, two) => one - two);
      if ((high + 0.05) / (low + 0.05) >= 3) strong++;
    }
    return { changed, strong };
  }, [focused, without]);
}

const named = (page) => page.evaluate(() => {
  const at = document.activeElement;
  const thing = at.closest("[data-thing]");
  return thing && at.closest(".sticker") && { thing: thing.dataset.thing, sticker: [...document.querySelectorAll(".table .sticker")].indexOf(at.closest(".sticker")), control: at.getAttribute("aria-label") ?? at.name ?? at.localName };
});

async function openTable(engine, options = {}) {
  const browser = await playwright[engine].launch();
  const page = await browser.newPage({ viewport: { width: 1512, height: 900 }, reducedMotion: "reduce", ...options });
  await stayHome(page);
  await page.goto(`${site.origin}/labs/`);
  // The delete button of a list line lights up with the focus, and that is no ring.
  await page.addStyleTag({ content: ".lcars-panel button { --_glow: 100% !important; --_letters: #000 !important } .table li { rotate: none !important } .table .sticker { transform: none !important }" });
  await page.waitForTimeout(500);
  return { browser, page };
}

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: a pressed control of the table draws no ring`, async () => {
    const { browser, page } = await openTable(engine);
    try {
      const rings = [];
      const all = page.locator(`.table .sticker :is(${CONTROLS})`);
      for (let at = 0; at < (await all.count()); at++) {
        const control = all.nth(at);
        if (!(await control.isVisible()) || (await control.evaluate((one) => getComputedStyle(one).pointerEvents === "none" && !one.closest("label, .globe")))) continue;
        await control.scrollIntoViewIfNeeded();
        const { x, y, width, height } = await control.boundingBox();
        await page.mouse.move(x + width / 2, y + height / 2);
        await page.mouse.down();
        await page.mouse.up();
        await page.waitForTimeout(80);
        const about = await named(page);
        if (!about) continue;
        // Text can be smoothed in another way while its field has the focus. A ring is dark, so only strong points count.
        const { strong } = await ringOf(page, about.sticker);
        if (strong > 60) rings.push(`${about.thing}: ${about.control} (${strong} points)`);
      }
      assert.deepEqual([...new Set(rings)], []);
    } finally {
      await browser.close();
    }
  });

for (const [name, options] of [["", {}], [" in forced colors", { forcedColors: "active" }]])
  test(`the Tab key shows a ring of 3 to 1 on every control of the table${name}`, async () => {
    const { browser, page } = await openTable("chromium", options);
    try {
      await page.locator(".table").evaluate((table) => { table.tabIndex = -1; table.focus(); });
      const weak = [], seen = new Set();
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press("Tab");
        const about = await named(page);
        if (!about) { if (await page.evaluate(() => !document.activeElement.closest(".table"))) break; continue; }
        await page.waitForTimeout(80);
        await page.evaluate(() => document.activeElement.closest(".sticker").scrollIntoView({ block: "center", behavior: "instant" }));
        const { strong } = await ringOf(page, about.sticker);
        seen.add(about.thing);
        if (strong < 60) weak.push(`${about.thing}: ${about.control} (${strong} points)`);
      }
      assert.equal(seen.size, await page.locator(".table [data-thing]").count(), `only ${[...seen]} were reached`);
      assert.deepEqual(weak, []);
    } finally {
      await browser.close();
    }
  });
