import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import sharp from "sharp";
import { serve } from "./serve.mjs";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
assert.ok(existsSync(path.join(dist, "index.html")), "build the site first: pnpm build");

/* The pages that stand on the paper. A company page is white, and a page without the footer has a ground of its own. */
const pages = readdirSync(dist, { recursive: true }).filter((file) => file.endsWith(".html")).filter((file) => {
  const html = readFileSync(path.join(dist, file), "utf8");
  return html.includes('<footer class="foot"') && !/<body[^>]*class="[^"]*\bcompany\b/.test(html);
}).map((file) => `/${file.replace(/index\.html$/, "")}`);
const SIZES = [[1512, 982], [1151, 1063], [412, 900]];
const EDGE = 4;   // px at each side of the window. Nothing but the paper is there
const STEP = 3;   // of 255. The light and the lamp change the paper little by little

/** The rows in which the paper gets lighter or darker at once, at both sides of the window. */
async function edgesOf(shot, bottom) {
  const { data, info } = await sharp(shot).greyscale().raw().toBuffer({ resolveWithObject: true });
  const rowOf = (y, from) => { let sum = 0; for (let x = from; x < from + EDGE; x++) sum += data[(y * info.width + x) * info.channels]; return sum / EDGE; };
  const stepAt = (y, from) => rowOf(y + 1, from) + rowOf(y + 2, from) - rowOf(y - 1, from) - rowOf(y - 2, from);
  const found = [];
  for (let y = 2; y < bottom - 3; y++) if ([0, info.width - EDGE].every((from) => Math.abs(stepAt(y, from)) / 2 > STEP)) found.push(y);
  return found;
}

for (const [name, args] of [["with a graphics card", ["--use-angle=metal"]], ["without a graphics card", []]])
  test(`the paper reaches the footer of each page without an edge, ${name}`, async (t) => {
    assert.ok(pages.length > 20, `only ${pages.length} pages found`);
    const browser = await playwright.chromium.launch({ args }), site = await serve(dist);
    t.after(() => { site.close(); return browser.close(); });
    const faults = [], left = pages.entries();
    await Promise.all(Array.from({ length: 3 }, async () => {
      const page = await browser.newPage();
      for (const [, route] of left) {
        await page.setViewportSize({ width: SIZES[0][0], height: SIZES[0][1] });
        await page.goto(site.origin + route);
        await page.addStyleTag({ content: ":root { --thejase-paper-grain: none !important }" });   // threads are no edges
        for (const [width, height] of SIZES) {
          await page.setViewportSize({ width, height });
          await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
          await page.waitForTimeout(400);
          const foot = await page.evaluate(() => {
            const top = document.querySelector(".foot").getBoundingClientRect().top, ends = [...document.querySelectorAll(".relief-shade")].map((sheet) => sheet.getBoundingClientRect().bottom);
            return { top, gap: ends.length ? top - Math.max(...ends) : 0 };
          });
          if (foot.gap > 1) faults.push(`${route} at ${width}: the drawing ends ${Math.round(foot.gap)} px above the footer`);
          const edges = await edgesOf(await page.screenshot(), Math.min(height, Math.floor(foot.top)));
          if (edges.length) faults.push(`${route} at ${width}: an edge across the page ${Math.round(foot.top - edges[0])} px above the footer`);
        }
      }
    }));
    assert.deepEqual(faults, []);
  });

test("the paper is plain and has borders in print, in forced colors and with more contrast", async (t) => {
  const browser = await playwright.chromium.launch(), site = await serve(dist);
  t.after(() => { site.close(); return browser.close(); });
  const faults = [];
  for (const [name, options, media] of [["forced colors", { forcedColors: "active" }], ["more contrast", { contrast: "more" }], ["print", {}, { media: "print" }]])
    for (const route of ["/", "/labs/", "/contact/", "/design-system/tile/"]) {
      const page = await browser.newPage(options);
      if (media) await page.emulateMedia(media);
      await page.goto(site.origin + route);
      const { grained, isLit, bare } = await page.evaluate(() => {
        const all = [...document.querySelectorAll("body, body *")].filter((node) => node.checkVisibility()), looks = all.flatMap((node) => [node, "::before"].map((part) => getComputedStyle(node, part === node ? null : part)));
        const edged = (style) => Number.parseFloat(style.borderTopWidth) > 0 || (style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0);
        return {
          grained: looks.some(({ backgroundImage }) => backgroundImage.includes("/linen.")),
          isLit: !["none", "normal"].includes(getComputedStyle(document.body, "::after").content),
          bare: [...document.querySelectorAll(".tile:not([data-neighbor])")].filter((tile) => ![null, "::before"].some((part) => edged(getComputedStyle(tile, part)))).length,
        };
      });
      if (grained) faults.push(`${route} in ${name}: threads of the paper`);
      if (isLit) faults.push(`${route} in ${name}: the warm light`);
      if (bare && !media) faults.push(`${route} in ${name}: ${bare} tiles without a border`);
      await page.close();
    }
  assert.deepEqual(faults, []);
});
