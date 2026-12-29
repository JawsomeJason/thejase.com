import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import { serve } from "./serve.mjs";

const PDF_BAR_POINTS = 35.77;
const BESIDE_THE_BAR = {
  "size of the title": 42 / PDF_BAR_POINTS,
  "gap before the title": 4.25 / PDF_BAR_POINTS,
  "gap after the title": 4.22 / PDF_BAR_POINTS,
  "gap under the elbow": 3.5 / PDF_BAR_POINTS,
  "gap between two blocks": 1.765 / PDF_BAR_POINTS,
  "column": 112.33 / PDF_BAR_POINTS,
  "elbow outside, along": 33.45 / PDF_BAR_POINTS,
  "elbow outside, down": 36.02 / PDF_BAR_POINTS,
  "elbow inside": 11.8 / PDF_BAR_POINTS,
};
/** The panel is small, so its labels and lines are larger beside the bar than in the PDF. To each other they have the measures of the PDF. */
const PDF_LABEL_POINTS = 10;
const BESIDE_THE_LABEL = {
  "inset of a label at the right": 2.74 / PDF_LABEL_POINTS,
  "size of a line": 9 / PDF_LABEL_POINTS,
  "step from line to line": 14 / PDF_LABEL_POINTS,
};
const TYPE = { title: ["Resume Narrow", "700", -0.0572], label: ["Resume Narrow", "400", -0.032], line: ["Resume Text", "400", 0] };
const NAME = "Jason T. Featheringham";
const NAME_BESIDE_THE_BAR = 340.13 / PDF_BAR_POINTS;
const MOST = 0.03;

let site;
before(async () => { site = await serve(fileURLToPath(new URL("../dist/", import.meta.url))); });
after(() => site.close());

const measure = (page, name) => page.evaluate((name) => {
  const top = document.querySelector(".lcars-top");
  const title = top.querySelector(".lcars-title");
  const write = (text) => { if ("value" in title) title.value = text; else title.textContent = text; };
  const giveRoomForTheName = () => { top.style.width = "300vw"; };
  giveRoomForTheName();
  write(name);
  const style = (element, part) => getComputedStyle(element, part);
  const px = (value) => parseFloat(value);
  const box = (element) => element.getBoundingClientRect();
  const probe = document.createElement("i");
  probe.style.position = "absolute";
  top.append(probe);
  const token = (value) => { probe.style.width = value; return box(probe).width; };
  const size = px(style(title).fontSize), tracking = px(style(title).letterSpacing);
  const bar = px(style(top, "::after").height);
  const from = box(title).left + px(style(title).paddingLeft), to = box(title).right - px(style(title).paddingRight) - tracking;
  const barStart = box(top).right - px(style(top, "::after").width);
  const [first, second] = document.querySelectorAll(".lcars-label");
  const lines = [...document.querySelectorAll(".lcars-lines")].find((list) => list.checkVisibility() && list.children.length > 1).children;
  const words = document.createRange();
  words.selectNodeContents(first);
  const label = px(style(first).fontSize);
  const face = (element) => [style(element).fontFamily.split(",")[0].replaceAll('"', ""), style(element).fontWeight, (px(style(element).letterSpacing) || 0) / px(style(element).fontSize)];
  const found = {
    bar: {
      "size of the title": size,
      "gap before the title": from - box(top).left - px(style(top, "::before").width),
      "gap after the title": barStart - to,
      "gap under the elbow": token("var(--gap)"),
      "gap between two blocks": box(second).top - box(first).bottom,
      "column": box(first).width,
      "elbow outside, along": token("var(--turn-x)"),
      "elbow outside, down": token("var(--turn-y)"),
      "elbow inside": token("var(--bend)"),
    },
    label: {
      "inset of a label at the right": px(style(first).paddingRight) + px(style(first).letterSpacing),
      "size of a line": px(style(lines[0]).fontSize),
      "step from line to line": box(lines[1]).top - box(lines[0]).top,
    },
    type: { title: face(title), label: face(first), line: face(lines[0]) },
    name: (to - from) / bar,
  };
  for (const key in found.bar) found.bar[key] /= bar;
  for (const key in found.label) found.label[key] /= label;
  return found;
}, name);

const away = (found, wanted) => Object.entries(wanted)
  .filter(([what, ratio]) => Math.abs(found[what] / ratio - 1) > MOST)
  .map(([what, ratio]) => `${what}: ${found[what].toFixed(4)}, and the PDF has ${ratio.toFixed(4)}`);

for (const engine of ["chromium", "webkit", "firefox"]) {
  test(`${engine}: the LCARS resume and the LCARS panel have the measures of the PDF`, async (t) => {
    const browser = await playwright[engine].launch();
    t.after(() => browser.close());
    for (const address of ["/resume-lcars/", "/labs/lcars/", "/"]) {
      await t.test(address, async () => {
        const page = await browser.newPage({ viewport: { width: 1512, height: 900 }, reducedMotion: "reduce" });
        await page.goto(site.origin + address);
        await page.locator(".lcars-top").scrollIntoViewIfNeeded();
        await page.evaluate(() => Promise.all(["700 1em 'Resume Narrow'", "1em 'Resume Narrow'", "1em 'Resume Text'"].map((font) => document.fonts.load(font))));
        const found = await measure(page, NAME);
        if (process.env.SHOW) console.log(engine, address, JSON.stringify(found));
        assert.deepEqual([...away(found.bar, BESIDE_THE_BAR), ...away(found.label, BESIDE_THE_LABEL), ...away(found, { name: NAME_BESIDE_THE_BAR })], []);
        for (const [what, [family, weight, tracking]] of Object.entries(TYPE)) {
          assert.deepEqual(found.type[what].slice(0, 2), [family, weight], what);
          assert.ok(Math.abs(found.type[what][2] - tracking) < 0.001, `${what}: letter spacing ${found.type[what][2]}`);
        }
      });
    }
  });
}
