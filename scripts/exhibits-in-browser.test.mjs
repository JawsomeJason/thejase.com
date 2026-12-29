import assert from "node:assert/strict";
import { test } from "node:test";
import { home, inBrowser } from "./in-browser.mjs";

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
