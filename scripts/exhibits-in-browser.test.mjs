import assert from "node:assert/strict";
import { test } from "node:test";
import { STILL } from "./frame-fit.mjs";
import { home, inBrowser, PAGES } from "./in-browser.mjs";

test("every link to another company names a page and a screen that exist", async () => {
  const screensOf = Object.fromEntries((await inBrowser("chromium", ["/hgtv/#mvp/home", "/diy-network/#mvp/kitchens"], async (page, address) => {
    await page.goto(home + address);
    await page.waitForFunction(() => [...document.querySelectorAll("#mvp *")].some(({ screens }) => screens));
    return [address.split("#")[0], await page.evaluate(() => {
      const host = [...document.querySelectorAll("#mvp *")].find(({ screens }) => screens);
      const { names, show } = host.screens;
      return { names, links: names.flatMap((name) => { show(name); return [...host.shadowRoot.querySelectorAll("a[data-to]")].map((link) => link.getAttribute("href")); }) };
    })];
  })));
  const links = Object.values(screensOf).flatMap(({ links }) => links);
  assert.ok(links.length > 20, `found ${links.length} links`);
  for (const link of links) {
    const [page, screen] = link.split("#mvp/");
    assert.ok(screensOf[page]?.names.includes(screen), link);
  }
});

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: each line of the editor opens and closes its day, by keys and by a press, and the demonstration can start again`, async () => {
    await inBrowser(engine, ["/food-network/"], async (page, address) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(home + address);
      const piece = page.locator(".twelve-days");
      await piece.scrollIntoViewIfNeeded();
      await page.waitForSelector(".twelve-days[data-ready]");
      const reset = () => piece.evaluate((host) => host.story.reset());
      const status = () => piece.getByRole("status").textContent();
      const day = (at) => piece.locator(".cocktails > li").nth(at - 1);
      await reset();
      assert.equal(await status(), "5 of 12 days are open");
      assert.match(await day(6).textContent(), /^Day 6, not open yet$/);

      for (const line of await piece.getByRole("checkbox").all()) {
        await line.focus();
        if (!(await line.isChecked())) await page.keyboard.press("Space");
      }
      assert.equal(await status(), "12 of 12 days are open");
      assert.ok(await day(12).getByRole("heading", { name: "Candy Cane Cooler" }).isVisible());
      assert.ok(!(await day(12).locator(".cover").isVisible()), "an open day still says that it is not open");

      await piece.getByRole("checkbox", { name: "Day 12, Candy Cane Cooler" }).focus();
      await page.keyboard.press("Space");
      assert.equal(await day(12).getByRole("heading").count(), 0, "a closed day tells its cocktail");
      await day(12).click();
      assert.equal(await status(), "12 of 12 days are open");
      await reset();
      assert.equal(await status(), "5 of 12 days are open");
    });
  });

/** It runs after the page is read and before a script of an exhibit. */
function keepEmptyPlaces() {
  const NEVER_HAS_TEXT = "img, video, audio, source, track, canvas, input, select, textarea, progress, meter, br, hr, wbr, style, script, svg, svg *";
  document.addEventListener("readystatechange", () => {
    if (document.readyState !== "interactive") return;
    window.emptyPlaces = [...document.querySelectorAll("[data-slot] *")].filter(({ shadowRoot }) => shadowRoot).flatMap((host) =>
      [...host.shadowRoot.querySelectorAll("*")].flatMap((element) => {
        const isPicture = element.matches("img") && !element.getAttribute("src");
        const isEmpty = !element.matches(NEVER_HAS_TEXT) && !element.textContent.trim() && !element.childElementCount;
        return isPicture || isEmpty ? [{ host, element, parent: element.parentNode, before: element.previousElementSibling, after: element.nextElementSibling }] : [];
      }));
  });
}

test("the HTML of every window has its content, so that no place waits for a script", async () => {
  const found = await inBrowser("chromium", PAGES.filter((address) => !["/", "/contact/"].includes(address)), async (page, address) => {
    await page.addInitScript(keepEmptyPlaces);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(home + address);
    const windows = await page.locator(".window:has(> [data-slot])").all();
    for (const window of windows) {
      await window.scrollIntoViewIfNeeded();
      if (!(await window.locator(STILL).count())) await window.locator("[data-ready]").first().waitFor({ state: "attached" });
    }
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    const filled = await page.evaluate(() => {
      const nowAt = ({ element, parent, before, after }) => {
        if (element.isConnected) return element;
        const next = before ? before.isConnected && before.nextElementSibling : parent.isConnected && parent.firstElementChild;
        return next !== after && next;
      };
      const isFull = (element) => element && (element.getAttribute("src") || element.textContent.trim());
      return window.emptyPlaces.filter((place) => isFull(nowAt(place)))
        .map(({ host, element }) => `.${host.classList[0]} ${element.localName}${[...element.classList].map((name) => `.${name}`).join("")}`);
    });
    return { windows: windows.length, filled: filled.map((place) => `${address} ${place}`) };
  });
  assert.ok(found.reduce((sum, { windows }) => sum + windows, 0) >= 30, "some windows were not looked at");
  assert.deepEqual(found.flatMap(({ filled }) => filled), [], "the build has to write what stands there at rest");
});
