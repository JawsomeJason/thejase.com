import assert from "node:assert/strict";
import { describe, test } from "node:test";
import playwright from "playwright";
import { home } from "./in-browser.mjs";
import { faultsNow, MOMENTS, openStillTiles, POINTERS, setTiles } from "./tile-pieces.mjs";

const WINDOW_HEIGHTS = [720, 830, 1000];
const MAIN_WIDTHS = [320, 390, 820, 1180, 1512, 1920];
const range = (from, to, step) => Array.from({ length: (to - from) / step + 1 }, (_, at) => from + at * step);

async function faultsAt(engine, height, widths, states, everySide) {
  const browser = await playwright[engine].launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1512, height } });
    await page.goto(home);
    await openStillTiles(page);
    const wrong = [];
    const brands = new Set();
    const turned = new Set();
    for (const width of widths) {
      await page.setViewportSize({ width, height });
      for (const state of states) {
        await setTiles(page, state);
        for (const { brand, side, size, faults } of await faultsNow(page, { everySide, checkCovered: true })) {
          brands.add(brand);
          turned.add(side);
          for (const fault of faults) wrong.push(`${brand} at ${width}x${height}, picture ${size}, side ${side}, ${JSON.stringify(state)}: ${fault}`);
        }
      }
    }
    assert.equal(brands.size, 15);
    assert.equal(turned.size > 1, everySide);
    return wrong;
  } finally {
    await browser.close();
  }
}

describe("every word, button, field and logo in a tile is whole or absent", { concurrency: 3 }, () => {
  for (const height of WINDOW_HEIGHTS) test(`in every window from 320 to 1920px, ${height}px high`, async () => {
    assert.deepEqual(await faultsAt("chromium", height, range(320, 1920, 20), [{ moment: 0 }, { moment: 0.5 }, { moment: 1 }], true), []);
  });
  for (const engine of ["chromium", "webkit", "firefox"]) test(`${engine}: at the main widths, with the pointer in the middle and in each corner, at each moment of the films`, async () => {
    assert.deepEqual(await faultsAt(engine, 830, MAIN_WIDTHS, [...POINTERS.map((pointer) => ({ pointer })), ...MOMENTS.map((moment) => ({ moment }))], false), []);
  });
});

test("the check itself sees a word, a black word, a button and a drawing that are cut, and a word that is covered", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1512, height: 1000 } });
    await page.goto(home);
    await openStillTiles(page);
    await setTiles(page, {});
    const faultsWith = async (css, tile = "kickstarter") => {
      await page.evaluate(([text, tile]) => {
        const root = document.querySelector(`#${tile} .screen > *`).shadowRoot;
        const sheet = root.querySelector("#seed") ?? root.appendChild(Object.assign(document.createElement("style"), { id: "seed" }));
        sheet.textContent = text;
      }, [css, tile]);
      return (await faultsNow(page, { checkCovered: true })).find(({ brand }) => brand === tile).faults.join("; ");
    };
    assert.equal(await faultsWith(""), "");
    assert.match(await faultsWith("h3 { white-space: nowrap; letter-spacing: 60px }"), /"Tumble.* is cut/);
    assert.match(await faultsWith("h3 { color: #000; white-space: nowrap; letter-spacing: 60px }"), /"Tumble.* is cut/);
    assert.match(await faultsWith(".save { position: relative; top: 20px }"), /the box \.save is cut/);
    assert.match(await faultsWith(".card > img { position: relative; z-index: 1; width: 200% }"), /"Tumble.* is covered/);
    assert.match(await faultsWith(".page { display: none }"), /empty hole/);
    await page.setViewportSize({ width: 412, height: 1000 });   // the picture of a phone has a logo
    await setTiles(page, {});
    assert.equal(await faultsWith(""), "");
    assert.match(await faultsWith(".logo { translate: -25px 0 }"), /the drawing in \.logo is cut/);
  } finally {
    await browser.close();
  }
});
