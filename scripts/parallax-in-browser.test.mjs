import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import playwright from "playwright";
import { home } from "./in-browser.mjs";

const PLACES = [[0.5, 0.5], [0.03, 0.05], [0.5, 0.05], [0.97, 0.05], [0.03, 0.5], [0.97, 0.5], [0.03, 0.95], [0.5, 0.95], [0.97, 0.95]];
let browser;
before(async () => { browser = await playwright.chromium.launch({ args: ["--disable-3d-apis"] }); });
after(() => browser.close());

const pullOf = (tile) => tile.evaluate((node) => Number(node.style.getPropertyValue("--thejase-pull")));
const isOut = (page, tile) => page.waitForFunction((node) => node.style.getPropertyValue("--thejase-pull") === "1.0000" && getComputedStyle(node.querySelector(".face")).getPropertyValue("--thejase-tile-go") === "1", tile);

const covered = (tile) => {
  const box = (node) => node.getBoundingClientRect();
  const meets = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const screen = box(tile.querySelector(".screen"));
  const job = tile.querySelector(".job");
  const words = document.createRange();
  words.selectNodeContents(job);
  const isTold = getComputedStyle(job).visibility === "visible" && Number(getComputedStyle(job).opacity) > 0.01;
  const found = [];
  const [own, logo] = [box(tile), tile.querySelector(".company-logo")];
  const isInside = ({ left, top, right, bottom }) => left > own.left && top > own.top && right < own.right && bottom < own.bottom;
  /* In a small tile the logo flies out of sight. */
  const isIn = ({ left, right, top, bottom }) => (left + right) / 2 > own.left && (left + right) / 2 < own.right && (top + bottom) / 2 > own.top && (top + bottom) / 2 < own.bottom;
  const parts = [...(tile.querySelector(".screen").firstElementChild.shadowRoot?.querySelectorAll("[part~=near]") ?? [])].filter((part) => part.getClientRects().length && meets(box(part), screen));
  if (!isInside(screen)) found.push("the page around it with its picture");
  if (isTold && ![words.getBoundingClientRect(), ...(isIn(box(logo)) ? [box(logo)] : [])].every(isInside)) found.push("the page around it with its words or logo");
  if (parts.some((part) => box(part).right > own.right || box(part).bottom > own.bottom || box(part).left < own.left)) found.push("the page around it with a button");
  if (isTold && [...words.getClientRects()].some((line) => meets(line, screen))) found.push("its role");
  if (isTold && meets(box(tile.querySelector(".company-logo")), screen)) found.push("its logo");
  for (const other of document.querySelectorAll(".tile[data-brand]")) {
    if (other !== tile && !other.querySelector(".is-pulled") && [tile.querySelector(".paint"), tile.querySelector(".screen")].some((layer) => !tile.matches(".cut") && meets(box(layer), box(other.querySelector(".company-logo"))))) found.push(`the logo of ${other.dataset.brand}`);
  }
  return found;
};

describe("the widths", { concurrency: true }, () => {
  for (const width of [820, 1180, 1512, 1920]) test(`at ${width}px every layer stays inside its tile and covers no words, wherever the pointer is`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 1000 } });
    await page.goto(home);
    const wrong = [];
    for (const tile of await page.$$(".tile[data-brand]")) {
      await page.mouse.move(1, 1);
      await tile.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
      const { x, y, width: wide, height: high } = await tile.boundingBox();
      const spots = await tile.evaluate((node, places) => places.filter(([across, down]) => { const q = node.getBoundingClientRect(); return document.elementFromPoint(q.x + q.width * across, q.y + q.height * down)?.closest(".tile") === node; }), PLACES);
      for (const [at, [across, down]] of spots.entries()) {
        await page.mouse.move(x + wide * across, y + high * down);
        if (at === 0) await isOut(page, tile);
        await page.waitForFunction(([node, want]) => Math.hypot(node.style.getPropertyValue("--thejase-light-x") - want[0], node.style.getPropertyValue("--thejase-light-y") - want[1]) < 0.02, [tile, [2 * across - 1, 2 * down - 1]]);
        const found = await tile.evaluate(covered);
        if (found.length) wrong.push(`${await tile.getAttribute("data-brand")} with the pointer at ${across}, ${down} covers ${found.join(" and ")}`);
      }
    }
    assert.deepEqual(wrong, []);
    await page.close();
  });
});

test("one number moves every part of a tile, and it can turn round half-way without a jump", async () => {
  const page = await browser.newPage({ viewport: { width: 1512, height: 1000 } });
  await page.goto(home);
  const tile = await page.$('.tile[data-brand="unicycle"]');
  const { x, y, width, height } = await tile.boundingBox();
  await tile.evaluate((node) => {
    window.seen = [];
    const { ground, screen, logo } = { ground: node.querySelector(".paint"), screen: node.querySelector(".screen"), logo: node.querySelector(".company-logo") };
    const look = () => {
      const read = (part) => Number(getComputedStyle(part).getPropertyValue("--thejase-pull"));
      window.seen.push({ at: performance.now(), pull: read(node), parts: [ground, screen, logo].map(read), height: Number(getComputedStyle(node).getPropertyValue("--thejase-formed-now")) });
      requestAnimationFrame(look);
    };
    look();
  });
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.waitForFunction((node) => node.style.getPropertyValue("--thejase-pull") > 0.5, tile);
  await page.mouse.move(750, 990);
  await page.waitForFunction((node) => node.style.getPropertyValue("--thejase-pull") === "0.0000", tile);
  const seen = await page.evaluate(() => window.seen);
  assert.ok(Math.max(...seen.map(({ pull }) => pull)) > 0.5);
  for (const { pull, parts, height: stands } of seen) {
    assert.deepEqual(parts, [pull, pull, pull]);
    assert.ok(Math.abs(stands - (2.5 + 21.5 * Math.max(0, pull))) < 0.01, `the height ${stands} does not belong to the pull ${pull}`);
  }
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
