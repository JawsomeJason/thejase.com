import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import playwright from "playwright";
import sharp from "sharp";
import { home } from "./in-browser.mjs";

const PAPER = [0xef, 0xf1, 0xf3];

/** The places in the gaps and beside the wall, at least 1px away from every tile, seen from the window. */
const gapsOf = () => {
  const wall = document.querySelector(".wall").getBoundingClientRect();
  const tiles = [...document.querySelectorAll(".tile")];
  const words = document.querySelector(".wall > hgroup").getBoundingClientRect();
  const spots = [];
  for (let y = Math.max(90, wall.top - 12); y < Math.min(innerHeight, wall.bottom); y += 3) for (let x = wall.left + 2; x < wall.right - 2; x += 3) {
    if (x > words.left - 4 && x < words.right + 4 && y > words.top - 4 && y < words.bottom + 4) continue;
    const isNear = [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([across, down]) => tiles.some((tile) => {
      const { left, top, right, bottom } = tile.getBoundingClientRect();
      if (x + across < left || x + across > right || y + down < top || y + down > bottom) return false;
      return !tile.matches(".cut") || document.elementsFromPoint(x + across, y + down).some((node) => node.closest(".tile") === tile);
    }));
    if (!isNear) spots.push([Math.round(x), Math.round(y)]);
  }
  return spots;
};

const pictureOf = async (page) => sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const byHowMuch = (one, two, at) => Math.max(...[0, 1, 2].map((part) => Math.abs(one[at + part] - two[at + part])));

/** Which part of the window the tile takes, as one letter for each px. A cut corner belongs to the page.
    The foil word turns with the pointer, and Chromium smooths the edges of a drawing again when something beside it moves, so the word and the other logos are left out. */
const outlineOf = (tile) => {
  const { left, top, right, bottom } = tile.getBoundingClientRect();
  const drawings = [document.querySelector("h1 .foiled"), ...document.querySelectorAll(".tile .company-logo, .tile .leads")].map((node) => node.getBoundingClientRect());
  const isDrawn = (x, y) => drawings.some((box) => x > box.left - 2 && x < box.right + 2 && y > box.top - 2 && y < box.bottom + 2);
  const taken = [];
  for (let y = 0; y < innerHeight; y++) for (let x = 0; x < innerWidth; x++) {
    const isBeside = x < left - 0.5 || x > right || y < top - 0.5 || y > bottom;
    const isBite = !isBeside && tile.matches(".cut") && [[2, 2], [-2, -2], [2, -2], [-2, 2]].every(([across, down]) => !document.elementsFromPoint(x + across, y + down).some((node) => node.closest(".tile") === tile));
    taken.push((isBeside || isBite) && !isDrawn(x, y) ? "." : "#");
  }
  return taken.join("");
};

let browser;
before(async () => { browser = await playwright.chromium.launch(); });
after(() => browser.close());

for (const width of [1512, 412]) test(`at ${width}px the page between the tiles is flat at rest`, async () => {
  const page = await browser.newPage({ viewport: { width, height: 1000 } });
  await page.goto(home);
  await page.waitForFunction(() => document.querySelector(".tile.is-drawn"));
  const { data, info } = await pictureOf(page);
  const spots = await page.evaluate(gapsOf);
  assert.ok(spots.length > 200, `only ${spots.length} places in the gaps`);
  assert.deepEqual(spots.filter(([x, y]) => byHowMuch(data.subarray((y * info.width + x) * 3), PAPER, 0) > 2), []);
  await page.close();
});

describe("a touched tile", { concurrency: 4 }, () => {
  for (const width of [820, 1180, 1512, 1920]) test(`at ${width}px a touched tile changes nothing outside its outline`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.goto(home);
    await page.waitForFunction(() => document.querySelector(".tile.is-drawn"));
    const wrong = [];
    for (const tile of await page.$$(".tile[data-brand]")) {
      await page.mouse.move(1, 1);
      await page.waitForFunction(() => !document.querySelector(".is-pulled"));
      await tile.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
      await page.waitForTimeout(250);
      const rest = await pictureOf(page);
      const taken = await tile.evaluate(outlineOf);
      const { x, y, width: wide, height } = await tile.boundingBox();
      for (const [across, down] of [[0.5, 0.35], [0.97, 0.06], [0.04, 0.05]]) {
        await page.mouse.move(x + wide * across, y + height * down);
        if (!(await tile.evaluate((node) => node.matches(":hover")))) continue;
        await page.waitForFunction((node) => node.style.getPropertyValue("--thejase-pull") === "1.0000", tile);
        await page.waitForTimeout(350);
        const { data } = await pictureOf(page);
        let places = 0, worst = 0;
        for (let at = 0; at < taken.length; at++) if (taken[at] === ".") {
          const by = byHowMuch(data, rest.data, at * 3);
          if (by > 2) places++;
          worst = Math.max(worst, by);
        }
        if (places) wrong.push(`${await tile.getAttribute("data-brand")} with the pointer at ${across}, ${down} changes ${places}px, by up to ${worst} of 255`);
      }
    }
    await page.close();
    assert.deepEqual(wrong, []);
  });
});
