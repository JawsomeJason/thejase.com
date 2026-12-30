import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { chromium } from "playwright";

const DIST = path.join(import.meta.dirname, "../dist");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const AIR = 20;
const CORNERS = [[0.97, 0.06], [0.03, 0.06], [0.03, 0.94], [0.97, 0.94]];

let server, home, browser;
before(async () => {
  server = createServer(({ url }, response) => {
    let file = path.join(DIST, decodeURIComponent(new URL(url, "http://site").pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!existsSync(file)) return response.writeHead(404).end();
    response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  home = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ args: ["--disable-3d-apis"] });   // it measures places, and without a graphics card the relief takes most of the time
});
after(async () => {
  await browser.close();
  server.close();
});

const clearanceOf = (tile) => {
  const box = tile.getBoundingClientRect();
  const words = document.createRange();
  words.selectNodeContents(tile.querySelector(".job"));
  const [logo, role, page] = [tile.querySelector(".inner > .company-logo"), words, tile.querySelector(".screen")].map((part) => part.getBoundingClientRect());
  const isLogoIn = logo.right > box.left && logo.left < box.right && logo.bottom > box.top && logo.top < box.bottom;
  const parts = isLogoIn ? [logo, role] : [role];
  return {
    isLogoIn,
    isRoleShown: Number(getComputedStyle(tile.querySelector(".job")).opacity) > 0.9,
    toEdge: Math.min(...parts.flatMap((part) => [part.left - box.left, box.right - part.right, part.top - box.top, box.bottom - part.bottom])),
    toPage: Math.min(...parts.map((part) => Math.max(part.left - page.right, page.left - part.right, part.top - page.bottom, page.top - part.bottom))),
  };
};

describe("the open tiles of the wall", { concurrency: true }, () => {
  for (const width of [1512, 3078]) test(`at ${width}px every open tile says role and years, with ${AIR}px of ground round them and the logo`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 1300 } });
    await page.goto(home);
    await page.waitForTimeout(300);
    await page.addStyleTag({ content: ".tile, .tile * { transition: none !important } .parallax { --thejase-parallax-spread: 0px !important; --thejase-parallax-lean: 0deg !important; --thejase-parallax-rise: 0 !important }" });
    const wrong = [];
    for (const name of await page.locator(".tile[data-brand]").evaluateAll((tiles) => tiles.map((tile) => tile.dataset.brand))) {
      const tile = page.locator(`.tile[data-brand="${name}"]`);
      for (const side of ["left", "right"]) {
        await page.mouse.move(2, 2);
        await tile.evaluate((element) => element.scrollIntoView({ block: "center" }));
        await page.waitForTimeout(250);
        const { x, y, width: wide, height } = await tile.boundingBox();
        await page.mouse.move(side === "left" ? x - 5 : x + wide + 5, y + height / 2);
        for (const [across, down] of CORNERS) {
          await page.mouse.move(x + wide * across, y + height * down, { steps: 3 });
          if (!(await tile.evaluate((element) => element.matches(":hover")))) continue;
          await page.waitForTimeout(450);
          const { isLogoIn, isRoleShown, toEdge, toPage } = await tile.evaluate(clearanceOf);
          const spot = `${name}, from the ${side}, pointer at ${across} ${down}`;
          if (!isRoleShown) wrong.push(`${spot}: no role`);
          if (isLogoIn && Math.min(toEdge, toPage) < AIR) wrong.push(`${spot}: ${toEdge.toFixed(1)}px to the edge, ${toPage.toFixed(1)}px to the page`);
          if (!isLogoIn && Math.min(toEdge, toPage) < 3) wrong.push(`${spot}: the role touches the edge or the page`);
        }
      }
    }
    await page.close();
    assert.deepEqual(wrong, []);
  });
});

test("the press area of every tile, and what lies on it, follow its outline", async () => {
  const page = await browser.newPage({ viewport: { width: 1512, height: 1300 } });
  await page.goto(home);
  const wrong = [];
  for (const tile of await page.$$(".tile[data-brand]")) {
    await tile.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await tile.hover({ position: { x: 60, y: 40 } });
    await page.waitForFunction((node) => node.querySelector(".is-pulled"), tile);
    const isRight = await tile.evaluate((node) => {
      const parts = [getComputedStyle(node.querySelector("a"), "::before"), getComputedStyle(node.querySelector("a"))];
      const round = getComputedStyle(node).borderRadius;
      return parts.every(({ clipPath, borderRadius }) => (node.matches(".cut") ? clipPath.startsWith("shape(") : clipPath === "none" && borderRadius === round));
    });
    if (!isRight) wrong.push(await tile.getAttribute("data-brand"));
  }
  await page.close();
  assert.deepEqual(wrong, []);
});
