import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import playwright from "playwright";
import { home } from "./in-browser.mjs";
import { reasonToSkipSpeedRun } from "./speed-on-call.mjs";

let browser;
before(async () => { browser = await playwright.chromium.launch({ args: ["--disable-3d-apis"] }); });
after(() => browser.close());

const pullOf = (tile) => tile.evaluate((node) => Number(node.style.getPropertyValue("--thejase-pull")));
const isWarm = (page) => page.waitForFunction(() => document.querySelector('.tile[data-brand="unicycle"]').style.getPropertyValue("--thejase-pull") === "1.0000");

test("one number moves every part of a tile, and it can turn round half-way without a jump", async () => {
  const page = await browser.newPage({ viewport: { width: 1512, height: 1000 } });
  await page.goto(home);
  const tile = await page.$('.tile[data-brand="unicycle"]');
  const { x, y, width, height } = await tile.boundingBox();
  await tile.evaluate((node) => {
    window.seen = [];
    const { ground, screen, logo } = { ground: node.querySelector(".shine"), screen: node.querySelector(".screen"), logo: node.querySelector(".company-logo") };
    const look = () => {
      const read = (part) => Number(getComputedStyle(part).getPropertyValue("--thejase-pull"));
      window.seen.push({ at: document.timeline.currentTime, pull: read(node), parts: [ground, screen, logo].map(read) });
    };
    addEventListener("pull", look);
  });
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.waitForFunction((node) => node.style.getPropertyValue("--thejase-pull") > 0.5, tile);
  await page.mouse.move(750, 990);
  await page.waitForFunction((node) => node.style.getPropertyValue("--thejase-pull") === "0.0000", tile);
  const seen = await page.evaluate(() => window.seen);
  assert.ok(Math.max(...seen.map(({ pull }) => pull)) > 0.5);
  for (const { pull, parts } of seen) assert.deepEqual(parts, [pull, pull, pull]);
  /* A frame can come late, so a step is judged by the time of its own frame. */
  for (let at = 1; at < seen.length; at++) assert.ok(Math.abs(seen[at].pull - seen[at - 1].pull) <= 0.012 * Math.max(17, seen[at].at - seen[at - 1].at), "it jumped");
  assert.equal(await pullOf(tile), 0);
  await page.close();
});

test("the keyboard pulls a tile out like the pointer, and with less motion the layers change without travel", async () => {
  const page = await browser.newPage({ viewport: { width: 1512, height: 1000 }, reducedMotion: "reduce" });
  await page.goto(home);
  const tile = await page.$('.tile[data-brand="unicycle"]');
  await tile.evaluate((node) => { window.seen = new Set(); const look = () => { window.seen.add(node.style.getPropertyValue("--thejase-pull")); requestAnimationFrame(look); }; look(); });
  await page.keyboard.press("Tab");
  for (let i = 0; i < 20 && !(await tile.evaluate((node) => node.contains(document.activeElement))); i++) await page.keyboard.press("Tab");
  await page.waitForFunction((node) => node.style.getPropertyValue("--thejase-pull") === "1.0000", tile);
  assert.deepEqual((await page.evaluate(() => [...window.seen])).filter((said) => said && said !== "0.0000" && said !== "1.0000"), []);
  await page.close();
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
      return parts.every(({ clipPath, borderRadius }) => (node.matches("[data-neighbor]") ? clipPath.startsWith("shape(") : clipPath === "none" && borderRadius === round));
    });
    if (!isRight) wrong.push(await tile.getAttribute("data-brand"));
  }
  await page.close();
  assert.deepEqual(wrong, []);
});

test("after the way back a tile takes its color as soon as it opens, in Firefox too, which says of no pointer that it enters", { skip: reasonToSkipSpeedRun() }, async () => {
  const firefox = await playwright.firefox.launch();
  const page = await firefox.newPage({ viewport: { width: 1512, height: 900 } });
  await page.goto(home);
  const tile = await page.$('.tile[data-brand="unicycle"]');
  const { x, y, width, height } = await tile.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await isWarm(page);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForURL(/unicycle/);
  await page.goBack();
  await page.waitForTimeout(600);
  await page.mouse.move(x + width / 2 + 4, y + height / 2);
  const waited = await page.evaluate(async () => {
    const began = performance.now();
    const node = document.querySelector('.tile[data-brand="unicycle"]');
    while (Number(node.style.getPropertyValue("--thejase-pull")) < 0.5 && performance.now() - began < 2000) await new Promise(requestAnimationFrame);
    return performance.now() - began;
  });
  await firefox.close();
  assert.ok(waited < 300, `it stood white for ${waited} ms`);
});

test("with less motion the picture and the logo of a tile change their places at once, and stand at no place between", async () => {
  const page = await browser.newPage({ viewport: { width: 1512, height: 1000 }, reducedMotion: "reduce" });
  await page.goto(home);
  const between = [];
  for (const brand of ["kickstarter", "travel-channel", "food-network"]) {
    const tile = page.locator(`.tile[data-brand="${brand}"]`);
    await page.mouse.move(1, 1);
    await tile.scrollIntoViewIfNeeded();
    await tile.evaluate((node) => {
      window.seen = new Set();
      window.isOver = false;
      const place = (part) => { const { x, y } = part.getBoundingClientRect(); return `${Math.round(x)} ${Math.round(y)}`; };
      const look = () => { window.seen.add(`${place(node.querySelector(".screen"))}, ${place(node.querySelector(".company-logo"))}`); if (!window.isOver) requestAnimationFrame(look); };
      look();
    });
    await tile.hover();
    await page.waitForTimeout(700);
    await page.mouse.move(1, 1);
    await page.waitForTimeout(1100);
    const seen = await page.evaluate(() => { window.isOver = true; return [...window.seen]; });
    if (seen.length !== 2) between.push(`${brand}: ${seen.join(" | ")}`);
  }
  await page.close();
  assert.deepEqual(between, []);
});
