import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import playwright from "playwright";
import { serve } from "./serve.mjs";

const { brands } = JSON.parse(readFileSync(new URL("../src/content/deck.json", import.meta.url), "utf8"));
const ENGINES = ["chromium", "webkit", "firefox"];
const LAPTOP = { viewport: { width: 1512, height: 830 } };
const PHONE = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true };
const AT_ONCE = 3;
const NOTCH = 120;
/* Firefox sends the wheel to the same area for 1.5 s: https://searchfox.org/mozilla-central/search?q=mousewheel.transaction.timeout */
const WHEEL_KEEPS_ITS_AREA_MS = 1600;

let server;
before(async () => { server = await serve(fileURLToPath(new URL("../dist/", import.meta.url))); });
after(() => server.close());

function helpers() {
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

async function eachExhibit(engine, options, visit) {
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
const letGoOver = async (page, x, y) => {
  await page.mouse.move(2, y);
  await page.mouse.down();
  await page.mouse.move(x, y);
  await page.mouse.up();
};

const turnTheWheel = async (page, times) => {
  for (let turn = 0; turn < times; turn++) {
    await page.mouse.wheel(0, NOTCH);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(400);
};

for (const engine of ENGINES)
  for (const reducedMotion of ["reduce", "no-preference"])
    test(`${engine}: the wheel over an exhibit moves the page, ${reducedMotion === "reduce" ? "at rest" : "while its story plays"}`, async () => {
      assert.deepEqual(await eachExhibit(engine, { ...LAPTOP, reducedMotion }, async (page, { x, y }) => {
        const was = await page.evaluate(() => window.scrollOffsets());
        await page.mouse.move(x, y);
        await turnTheWheel(page, 3);
        const is = await page.evaluate(() => window.scrollOffsets());
        return is.page - was.page < NOTCH ? `the page moved ${Math.round(is.page - was.page)}px` : "";
      }), []);
    });

for (const engine of ENGINES)
  test(`${engine}: the wheel still moves the page after the story pressed a key`, async () => {
    const browser = await playwright[engine].launch();
    try {
      const page = await browser.newPage(LAPTOP);
      await page.addInitScript(helpers);
      await page.goto(`${server.origin}/food-network/`);
      const at = await page.evaluate(() => [...document.querySelectorAll(".frame")].findIndex((frame) => frame.querySelector(".fn-real")));
      await page.evaluate((index) => window.scrollToExhibit(index), at);
      await page.waitForFunction(() => window.exhibit.screens.now().startsWith("search/"));
      const { x, y } = await page.evaluate((index) => window.scrollToExhibit(index), at);
      const was = await page.evaluate(() => scrollY);
      await page.mouse.move(x, y);
      await page.mouse.wheel(0, NOTCH);
      await page.waitForFunction((top) => scrollY > top, was, { timeout: 10_000 });
    } finally {
      await browser.close();
    }
  });

test("a finger over an exhibit moves the page", async () => {
  assert.deepEqual(await eachExhibit("chromium", { ...PHONE, reducedMotion: "reduce" }, async (page, { x, y }, context) => {
    const was = await page.evaluate(() => window.scrollOffsets());
    const session = await context.newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let moved = 20; moved <= 320; moved += 20) {
      await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - moved }] });
      await page.waitForTimeout(16);
    }
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(300);
    const is = await page.evaluate(() => window.scrollOffsets());
    return is.page - was.page < 200 ? `the page moved ${Math.round(is.page - was.page)}px` : "";
  }), []);
});

for (const engine of ENGINES)
  test(`${engine}: who has pressed something reads inside, and at the end the page moves on`, async () => {
    assert.deepEqual(await eachExhibit(engine, { ...LAPTOP, reducedMotion: "reduce" }, async (page, { x, y }) => {
      await letGoOver(page, x, y);
      if (!await page.evaluate(() => window.exhibit.classList.contains("used"))) return "the visitor did not count";
      const area = await page.evaluate(([left, top]) => {
        let part = window.exhibit.shadowRoot.elementFromPoint(left, top);
        while (part && !(/auto|scroll/.test(getComputedStyle(part).overflowY) && part.scrollHeight - part.clientHeight > 40)) part = part.parentElement;
        window.area = part;
        part?.scrollTo({ top: 0, behavior: "instant" });
        return Boolean(part);
      }, [x, y]);
      if (!area) return "";
      await turnTheWheel(page, 2);
      const inside = await page.evaluate(() => window.area.scrollTop);
      await page.evaluate(() => window.area.scrollTo({ top: window.area.scrollHeight, behavior: "instant" }));
      await page.waitForTimeout(2000);
      const was = await page.evaluate(() => scrollY);
      await turnTheWheel(page, 4);
      const moved = await page.evaluate(() => scrollY) - was;
      return [inside < 20 && "it does not scroll inside", moved < NOTCH && `at its end the page moved ${Math.round(moved)}px`].filter(Boolean).join(", ");
    }), []);
  });

test("a page that the browser kept comes back with an exhibit that nobody has used", async () => {
  const browser = await playwright.chromium.launch({ channel: "chromium", ignoreDefaultArgs: ["--disable-back-forward-cache"] });
  try {
    const page = await browser.newPage(LAPTOP);
    await page.addInitScript(helpers);
    const used = () => page.locator("[data-slot] > .used").count();
    await page.goto(`${server.origin}/hgtv/`);
    await page.locator("[data-slot] > [data-ready]").first().waitFor({ state: "attached" });
    await page.evaluate(() => { window.isKept = true; });
    const { x, y } = await page.evaluate(() => window.scrollToExhibit(0));
    await letGoOver(page, x, y);
    assert.equal(await used(), 1);
    await page.goto(`${server.origin}/resume/`);
    await page.goBack({ waitUntil: "commit" });
    await page.waitForFunction(() => location.pathname === "/hgtv/");
    assert.equal(await page.evaluate(() => window.isKept), true, "the browser did not keep the page, so this test says nothing");
    assert.equal(await used(), 0);
  } finally {
    await browser.close();
  }
});
