import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import sharp from "sharp";
import { home } from "./in-browser.mjs";

const CARD = ["--use-angle=metal"], NO_CARD = ["--disable-3d-apis"];
const open = async (t, { args = CARD, engine = "chromium", ...options } = {}) => {
  const browser = await playwright[engine].launch(engine === "chromium" ? { args } : {});
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1151, height: 1063 }, ...options });
  await page.goto(home);
  await page.waitForTimeout(1300);
  return page;
};

const FOOT_PX = 3, WIDE_PX = 30, PAPER_PX = 80;
async function shadeUnder(page, brand, across = 0.5) {
  const { x, y, width, height } = await page.locator(`.tile[data-brand="${brand}"]`).boundingBox();
  const { data, info } = await sharp(await page.screenshot()).greyscale().raw().toBuffer({ resolveWithObject: true });
  const light = (down) => { let sum = 0; for (let along = 0; along < 80; along++) sum += data[(Math.round(y + height + down) * info.width + Math.round(x + width * across - 40 + along)) * info.channels]; return sum / 80; };
  const paper = light(PAPER_PX);
  return { foot: paper - light(FOOT_PX), wide: paper - light(WIDE_PX) };
}

for (const [name, options] of [
  ["under the sun", {}],
  ["without a graphics card", { args: NO_CARD }],
  ["with reduced motion", { reducedMotion: "reduce" }],
]) test(`a tile is a plateau, with a crisp foot and a wide shade that goes on after it: ${name}`, async (t) => {
  const { foot, wide } = await shadeUnder(await open(t, options), "nerdwallet");
  assert.ok(foot > 12, `the foot is ${foot.toFixed(1)} darker than the paper`);
  assert.ok(wide > 3 && wide < foot / 2, `${WIDE_PX} px below it the paper is ${wide.toFixed(1)} darker`);
});

test("a tile with a cut corner is the same plateau without a graphics card", async (t) => {
  const { foot, wide } = await shadeUnder(await open(t, { args: NO_CARD }), "kickstarter", 0.25);
  assert.ok(foot > 12 && wide > 3, `${foot.toFixed(1)} and ${wide.toFixed(1)}`);
});

test("on a phone a tile has it too, and the page is not wider than the window", async (t) => {
  const page = await open(t, { viewport: { width: 412, height: 900 } });
  await page.locator('.tile[data-brand="kickstarter"]').evaluate((tile) => scrollTo({ top: tile.getBoundingClientRect().top + scrollY - 200, behavior: "instant" }));
  await page.waitForTimeout(900);
  const right = await page.locator('.tile[data-brand="kickstarter"]').evaluate((tile) => getComputedStyle(tile).getPropertyValue("--thejase-relief-shape"));
  assert.equal(right, "plateau");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: on the way back from a page no frame shows a tile without its wide shade`, async (t) => {
    const page = await open(t, { engine });
    await page.locator('.tile[data-brand="clover-health"] > a').click();
    await page.waitForURL("**/clover-health/");
    await page.waitForTimeout(1200);
    await page.addInitScript(() => {
      window.seen = [];
      const look = () => {
        const tile = document.querySelector('.tile[data-brand="hunters-alley"]');
        if (tile) seen.push("sun" in document.documentElement.dataset ? Boolean(document.querySelector(".relief-shade")) : getComputedStyle(tile, "::before").boxShadow.split(/px(?: inset)?, /).some((layer) => !layer.includes('inset') && Number(/([\d.]+)px [-\d.]+(?:px)?$/.exec(layer)?.[1]) > 24));
        if (seen.length < 90) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.goBack();
    await page.waitForFunction(() => window.seen.length >= 60);
    const seen = await page.evaluate(() => window.seen);
    assert.ok(seen.every(Boolean), `${seen.filter((one) => !one).length} of ${seen.length} frames, the first at ${seen.indexOf(false)}`);
  });

test("where colors are forced or somebody wants more contrast, an outline marks a tile", async (t) => {
  for (const options of [{ forcedColors: "active" }, { contrast: "more" }]) {
    const page = await open(t, options);
    const { style, width } = await page.locator('.tile[data-brand="clover-health"]').evaluate((tile) => { const { outlineStyle: style, outlineWidth: width } = getComputedStyle(tile); return { style, width }; });
    assert.ok(style === "solid" && parseFloat(width) >= 1, `${JSON.stringify(options)}: ${style} ${width}`);
  }
});

test("a button and a key are no plateau", async (t) => {
  const page = await open(t);
  for (const [address, thing, shape] of [["/design-system/button/", '.button[data-variant="secondary"]', "dome"], ["/labs/keyboard/", ".keyboard-cap", "plain"]]) {
    await page.goto(new URL(address, home).href);
    await page.waitForTimeout(700);
    assert.equal(await page.locator(thing).first().evaluate((node) => getComputedStyle(node).getPropertyValue("--thejase-relief-shape")), shape, address);
  }
});

test("one line turns a button into a plateau: a glow and a shade as wide as its height asks for", async (t) => {
  const page = await open(t);
  await page.goto(new URL("/design-system/button/", home).href);
  await page.waitForTimeout(700);
  const button = page.locator('.button[data-variant="secondary"]').first();
  /* The blur of each layer that shows, in heights of the button. */
  const blurs = () => button.evaluate((node) => {
    const height = Number(getComputedStyle(node).getPropertyValue("--thejase-elevation"));
    return getComputedStyle(node, "::before").boxShadow.split(/, (?=\w+\()/).filter((layer) => !/ \/ 0\)/.test(layer) && !layer.endsWith("inset")).map((layer) => Number((parseFloat(layer.split("px ")[2]) / height).toFixed(1)));
  });
  const has = (list) => list.includes(1.8) && list.some((blur) => blur > 2.3);
  assert.ok(!has(await blurs()), "the button is a plateau already, so this proves nothing");
  await page.addStyleTag({ content: "@layer components { .button { --thejase-relief-shape: plateau } }" });
  await page.waitForTimeout(500);
  assert.ok(has(await blurs()), JSON.stringify(await blurs()));
});
