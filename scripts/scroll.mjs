import assert from "node:assert/strict";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import playwright from "playwright";
import { serve } from "./serve.mjs";

const { brands } = JSON.parse(readFileSync(new URL("../src/content/deck.json", import.meta.url), "utf8"));
export const ENGINES = ["chromium", "webkit", "firefox"];
export const LAPTOP = { viewport: { width: 1512, height: 830 } };
export const PHONE = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true };
const AT_ONCE = 3;
export const NOTCH = 120;
/* Firefox sends the wheel to the same area for 1.5 s: https://searchfox.org/mozilla-central/search?q=mousewheel.transaction.timeout */
const WHEEL_KEEPS_ITS_AREA_MS = 1600;

export let server;
before(async () => { server = await serve(fileURLToPath(new URL("../dist/", import.meta.url))); });
after(() => server.close());

export function helpers() {
  window.scrollToExhibit = (at) => {
    const frame = document.querySelectorAll(".frame")[at];
    scrollTo({ top: scrollY + frame.getBoundingClientRect().top - 100, behavior: "instant" });
    window.exhibit = frame.querySelector("[data-slot]")?.firstElementChild;
    if (!window.exhibit?.shadowRoot) return;
    const box = window.exhibit.getBoundingClientRect(), top = Math.max(box.top, 60), bottom = Math.min(box.bottom, innerHeight - 60);
    return { name: `${location.pathname.slice(1)}${window.exhibit.classList[0]}`, x: Math.round(box.left + box.width / 2), y: Math.round((top + bottom) / 2) };
  };
  window.scrollOffsets = () => ({ page: scrollY, exhibit: [...window.exhibit.shadowRoot.querySelectorAll("*")].reduce((sum, { scrollTop }) => sum + scrollTop, 0) });
}

export async function eachExhibit(engine, options, visit) {
  const browser = await playwright[engine].launch();
  try {
    const context = await browser.newContext(options);
    context.setDefaultTimeout(90_000);
    await context.addInitScript(helpers);
    const waiting = [...brands], wrong = [];
    let seen = 0;
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      while (waiting.length) {
        const company = waiting.shift(), page = await context.newPage();
        await page.goto(`${server.origin}/${company}/`);
        const frames = await page.evaluate(() => document.querySelectorAll(".frame").length);
        for (let at = 0; at < frames; at++) {
          await page.evaluate((index) => window.scrollToExhibit(index), at);
          await page.waitForTimeout(900);
          const middle = await page.evaluate((index) => window.scrollToExhibit(index), at);
          if (!middle) continue;
          seen++;
          const said = await visit(page, middle, context);
          if (said) wrong.push(`${middle.name}: ${said}`);
          await page.waitForTimeout(WHEEL_KEEPS_ITS_AREA_MS);
        }
        await page.close();
      }
    }));
    assert.ok(seen >= 18, `found only ${seen} exhibits`);
    return wrong.sort();
  } finally {
    await browser.close();
  }
}

/* A press that ends over an exhibit uses it and presses nothing in it. */
export const letGoOver = async (page, x, y) => {
  await page.mouse.move(2, y);
  await page.mouse.down();
  await page.mouse.move(x, y);
  await page.mouse.up();
};

export const turnTheWheel = async (page, times) => {
  for (let turn = 0; turn < times; turn++) {
    await page.mouse.wheel(0, NOTCH);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(400);
};
