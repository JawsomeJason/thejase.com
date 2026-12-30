/**
 * Draws the pictures of the tiles from the built site, to look at them side by side.
 * node scripts/tile-sheet.mjs <file.png>            all tiles in four windows
 * node scripts/tile-sheet.mjs <file.png> <company>  one tile at the sizes it takes between 320 and 1920px
 */
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";
import { serve } from "./serve.mjs";
import { openStillTiles, setTiles } from "./tile-pieces.mjs";

const [file, brand] = process.argv.slice(2);
if (!file) throw new Error("say where the picture goes: node scripts/tile-sheet.mjs tiles.png [company]");
const WINDOWS = [[390, 560], [820, 700], [1180, 1000], [1512, 1320]];
const MOST = 40;
const site = await serve(fileURLToPath(new URL("../dist", import.meta.url)));
const browser = await chromium.launch();

async function drawAll() {
  const columns = await Promise.all(WINDOWS.map(async ([width]) => {
    const page = await browser.newPage({ viewport: { width, height: 830 }, deviceScaleFactor: 1.5 });
    await page.goto(`${site.origin}/`);
    await openStillTiles(page);
    await setTiles(page, { pointer: [0.3, 0.3] });
    await page.waitForTimeout(800);
    const shots = [];
    for (const tile of await page.$$(".tile[data-brand]")) {
      const input = await tile.screenshot();
      shots.push({ input, high: (await sharp(input).metadata()).height });
    }
    return shots;
  }));
  const parts = [];
  const lefts = WINDOWS.map((_, at) => 20 + WINDOWS.slice(0, at).reduce((sum, [, wide]) => sum + wide, 0));
  let top = 40;
  for (const row of columns[0].keys()) {
    for (const [at, shots] of columns.entries()) parts.push({ input: shots[row].input, left: lefts[at], top });
    top += Math.max(...columns.map((shots) => shots[row].high)) + 34;
  }
  const width = WINDOWS.reduce((sum, [, wide]) => sum + wide, 40);
  const heads = WINDOWS.map(([wide], at) => `<text x="${lefts[at]}" y="26" font-family="Helvetica" font-size="22">window ${wide} px</text>`).join("");
  await sharp({ create: { width, height: top, channels: 3, background: "#eceef0" } }).composite([{ input: Buffer.from(`<svg width="${width}" height="36">${heads}</svg>`), left: 0, top: 0 }, ...parts]).png().toFile(file);
}

async function drawOne() {
  const page = await browser.newPage({ viewport: { width: 1512, height: 830 } });
  await page.goto(`${site.origin}/`);
  const sizes = new Map();
  for (const height of [720, 830, 1000]) for (let width = 320; width <= 1920; width += 40) {
    await page.setViewportSize({ width, height });
    for (const [wide, high] of await page.evaluate((name) => {
      const tile = document.querySelector(`.tile[data-brand="${name}"]`);
      const sides = getComputedStyle(tile.querySelector(".face")).getPropertyValue("--thejase-tile-sides").trim().split(/\s+/);
      const found = sides.map((side, at) => {
        if (at) tile.dataset.from = side;
        const { offsetWidth, offsetHeight } = tile.querySelector(".screen");
        return [offsetWidth, offsetHeight];
      });
      delete tile.dataset.from;
      return found;
    }, brand)) sizes.set(`${Math.round(wide / 30)}/${Math.round(high / 15)}`, [wide, high]);
  }
  const all = [...sizes.values()].sort(([a, b], [c, d]) => b - d || a - c);
  await page.setViewportSize({ width: 1800, height: 400 });
  await page.evaluate(async ([name, boxes]) => {
    const inside = document.querySelector(`.tile[data-brand="${name}"] .screen > *`).shadowRoot.innerHTML;
    document.body.replaceChildren();
    document.body.style.cssText = "display:flex;flex-wrap:wrap;gap:26px 14px;padding:14px;background:#999;align-items:start";
    for (const [wide, high] of boxes) {
      const box = document.createElement("div");
      box.style.cssText = `overflow:clip;border-radius:8px;width:${wide}px;height:${high}px;--thejase-turn:1`;
      box.attachShadow({ mode: "open" }).innerHTML = inside;
      for (const image of box.shadowRoot.querySelectorAll("img")) image.loading = "eager";
      const label = Object.assign(document.createElement("small"), { textContent: `${wide}x${high}` });
      const both = document.createElement("div");
      both.append(box, label);
      document.body.append(both);
    }
    await document.fonts.ready;
  }, [brand, all.filter((_, at) => at % Math.ceil(all.length / MOST) === 0)]);
  await page.waitForTimeout(900);
  await page.screenshot({ path: file, fullPage: true });
}

try {
  await (brand ? drawOne() : drawAll());
} finally {
  await browser.close();
  site.close();
}
