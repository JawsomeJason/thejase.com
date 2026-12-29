/**
 * Draws public/share.jpg, the picture of a shared link, from the built home page.
 * Run it when `pnpm check` says the wall changed: pnpm share:picture
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("..", import.meta.url);
const read = (file) => readFileSync(new URL(file, root), "utf8");
const MARK = "src/data/share-picture.json";

/** What the picture shows: the words, the colors, the logos and where the tiles stand. */
export function pictureMark() {
  const { name, jobTitle, strong } = JSON.parse(read("src/content/labels.json"));
  const logos = readdirSync(new URL("src/assets/logos/", root)).sort().map((file) => read(`src/assets/logos/${file}`));
  const parts = [name, jobTitle, strong, JSON.parse(read("src/content/deck.json")).home.opening.line, ...["src/site/brands.ts", "src/wall/places.ts", "src/wall/shapes.ts", "src/wall/contour.ts", "src/wall/ways.ts", "src/styles/thejase/tokens.css"].map(read), ...logos];
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 12);
}

export const pictureProblems = () =>
  JSON.parse(read(MARK)).v === pictureMark() ? [] : ["public/share.jpg: older than the wall (run `pnpm share:picture`)"];

async function draw() {
  const { chromium } = await import("playwright");
  const { default: sharp } = await import("sharp");
  const { serve } = await import("./serve.mjs");
  const site = await serve(fileURLToPath(new URL("dist/", root)));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, reducedMotion: "reduce", colorScheme: "light" });
    await page.goto(`${site.origin}/`);
    await page.evaluate(() => {
      const who = document.querySelector(".masthead > p");
      who.classList.add("who");
      document.querySelector(".wall > hgroup").prepend(who);
      document.querySelector(".masthead").remove();
    });
    await page.addStyleTag({
      content: `@layer page {
        .home .wall { --thejase-spacing-row: 71px; padding-block-start: 24px }
        .home .wall > hgroup > p:not(.who) { display: none }
        .home .wall > hgroup > h1 { font-size: 73px; text-wrap: wrap }
        .home .wall > hgroup > .who { margin: 0 0 24px; font: 600 42px / 1.2 var(--thejase-font-sans); max-inline-size: none }
        .home .wall > hgroup > .who span { display: block; font-weight: 400; color: var(--thejase-color-text-muted) }
      }`,
    });
    await page.evaluate(() => document.fonts.ready);
    const shot = await page.screenshot();
    const picture = await sharp(shot).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
    writeFileSync(new URL("public/share.jpg", root), picture);
    writeFileSync(new URL(MARK, root), `${JSON.stringify({ v: pictureMark(), image: createHash("sha256").update(picture).digest("hex").slice(0, 12), width: 1200, height: 630 }, null, 2)}\n`);
  } finally {
    await browser.close();
    site.close();
  }
}

/** Not awaited: the audit imports check.mjs, which imports this file, and an await would never settle. */
if (process.argv[1] === fileURLToPath(import.meta.url)) draw();
