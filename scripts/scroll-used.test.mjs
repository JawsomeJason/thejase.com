import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { ENGINES, LAPTOP, NOTCH, PHONE, server, helpers, eachExhibit, letGoOver, turnTheWheel } from "./scroll.mjs";

for (const engine of ENGINES)
  test(`${engine}: the wheel still moves the page after the story pressed a key`, async () => {
    const browser = await playwright[engine].launch();
    try {
      const page = await browser.newPage(LAPTOP);
      await page.addInitScript(helpers);
      await page.goto(`${server.origin}/food-network/`);
      const at = await page.evaluate(() => [...document.querySelectorAll(".frame")].findIndex((frame) => frame.querySelector(".fn-real")));
      await page.evaluate((index) => window.scrollToExhibit(index), at);
      await page.waitForFunction(() => window.exhibit.screens?.now().startsWith("search/"));
      const { x, y } = await page.evaluate((index) => window.scrollToExhibit(index), at);
      const was = await page.evaluate(() => scrollY);
      await page.mouse.move(x, y);
      await page.mouse.wheel(0, NOTCH);
      await page.waitForFunction((top) => scrollY > top, was, { timeout: 10_000 });
    } finally {
      await browser.close();
    }
  });

const LIST_STATES = {
  "before its script arrives": { width: 600, prepare: (page) => page.route(/\.js$/, () => {}), isOpen: (host) => !("ready" in host.dataset) },
  "while its story plays": { width: 412, prepare: () => {}, isOpen: (host) => "ready" in host.dataset },
};
for (const [state, { width, prepare, isOpen }] of Object.entries(LIST_STATES))
  test(`on a slow narrow screen, the list of the Brightwheel editor leaves the wheel to the page ${state}`, async () => {
    const browser = await playwright.chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width, height: 860 } });
      await page.addInitScript(helpers);
      await prepare(page);
      await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 6 });
      await page.goto(`${server.origin}/brightwheel/`, { waitUntil: "commit" });
      await page.locator(".tokens-editor .win").waitFor();
      const at = await page.evaluate(() => [...document.querySelectorAll(".frame")].findIndex((frame) => frame.querySelector(".tokens-editor")));
      await page.evaluate((index) => window.scrollToExhibit(index), at);
      const list = await page.waitForFunction(`(() => {
        const list = window.exhibit.shadowRoot.querySelector(".options");
        return (${isOpen})(window.exhibit) && list?.scrollHeight > list?.clientHeight + 1 && list;
      })()`, null, { timeout: 30_000 });
      const { x, y, height } = await list.boundingBox();
      const was = await page.evaluate(() => scrollY);
      await page.mouse.move(x + 20, y + height / 2);
      await page.mouse.wheel(0, NOTCH);
      await page.waitForFunction((top) => scrollY > top, was, { timeout: 5000 });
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
