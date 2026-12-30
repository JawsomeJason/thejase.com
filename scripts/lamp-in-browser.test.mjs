import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import { home, PAGES } from "./in-browser.mjs";

const PLACES = [[500, 640], [60, 480], [950, 890], [1425, 385]];
const open = async (t, { args = ["--use-angle=metal"], ...options } = {}) => {
  const browser = await playwright.chromium.launch({ args });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options });
  await page.goto(home);
  return page;
};

test("the lamp turns the shades of the page and no shade in a picture", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-lamp]");
  const pictures = new Set(), papers = new Set();
  for (const [x, y] of PLACES) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(900);
    const { picture, paper } = await page.evaluate(() => {
      const partsOf = (root) => [...root.querySelectorAll("*")].flatMap((node) => [node, ...(node.shadowRoot ? partsOf(node.shadowRoot) : [])]);
      const shades = [...document.querySelectorAll(".tile:not(.held, :hover) .screen")].flatMap((screen) => [screen, ...partsOf(screen)]).map((node) => { const { boxShadow, filter } = getComputedStyle(node); return boxShadow + filter + getComputedStyle(node).getPropertyValue("--thejase-light-direction"); });
      const drawing = document.querySelector("body > .formed-shade"), copy = Object.assign(document.createElement("canvas"), { width: 160, height: 100 }).getContext("2d");
      copy.drawImage(drawing, 0, 0, drawing.width, innerHeight * (drawing.width / drawing.offsetWidth), 0, 0, 160, 100);
      return { picture: [...new Set(shades)].sort().join(), paper: copy.getImageData(0, 0, 160, 100).data.join() };
    });
    pictures.add(picture);
    papers.add(paper);
  }
  assert.equal(papers.size, PLACES.length, "the shades of the page do not follow the mouse");
  assert.equal(pictures.size, 1, "a shade in a picture follows the mouse");
});

test("no page breaks under the lamp, and no shade in the interface of a company follows it", async (t) => {
  const page = await open(t);
  const faults = [];
  page.on("pageerror", ({ message }) => faults.push(`${new URL(page.url()).pathname}: ${message}`));
  const pages = [...PAGES, "/resume/", "/labs/", "/design-system/", "/design-system/materials/"];
  for (const address of pages) {
    await page.goto(new URL(address, home).href);
    await page.waitForTimeout(500);
    /* An interface plays by itself, so a part is asked only for the side of its light and not for its place. */
    const sides = () => page.evaluate(() => {
      const partsOf = (root) => [...root.querySelectorAll("*")].flatMap((node) => [node, ...(node.shadowRoot ? partsOf(node.shadowRoot) : [])]);
      return [...new Set([...document.querySelectorAll("[data-slot]")].flatMap(partsOf).map((node) => getComputedStyle(node).getPropertyValue("--thejase-light-direction")).filter(Boolean))].join();
    });
    const seen = new Set();
    for (const [x, y] of PLACES.slice(0, 2)) {
      await page.mouse.move(x, y);
      await page.waitForTimeout(300);
      seen.add(await sides());
    }
    if (address in { "/brightwheel/": 1, "/pagerduty/": 1, "/hgtv/": 1 } && ![...seen][0]) faults.push(`${address}: no interface was found`);
    if (seen.size > 1 || [...seen][0].includes(",")) faults.push(`${address}: the light in the interface has the sides ${[...seen].join(" and ")}`);
  }
  assert.deepEqual(faults, []);
});

for (const [name, options] of [["without a graphics card", { args: [] }], ["with reduced motion", { reducedMotion: "reduce" }], ["on a phone", { hasTouch: true, isMobile: true }]]) {
  test(`the shades stand still ${name}`, async (t) => {
    const page = await open(t, options);
    await page.waitForTimeout(1500);
    await page.mouse.move(700, 600);
    assert.equal(await page.locator("[data-lamp], .formed-shade").count(), 0);
    assert.notEqual(await page.locator("#unicycle").evaluate((node) => getComputedStyle(node).boxShadow), "none");
  });
}

test("the lamp hangs high over the paper, higher over a tile and highest over a small thing, and sinks again", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-lamp]");
  const height = () => page.locator("body > .formed-shade").evaluate((node) => Number(getComputedStyle(node).getPropertyValue("--thejase-light-now")));
  const heights = [];
  for (const place of [undefined, "#unicycle", undefined, ".sticker >> nth=0", undefined]) {
    if (place) {
      await page.locator(place).scrollIntoViewIfNeeded();
      await page.locator(place).hover();
    } else await page.mouse.move(3, 450);
    await page.waitForTimeout(1300);
    heights.push(await height());
  }
  assert.deepEqual(heights, [130, 210, 130, 274, 130]);
  await page.locator("#unicycle > a").focus();
  await page.keyboard.press("Tab");
  await page.waitForTimeout(1300);
  assert.equal(await height(), 210, "the lamp does not rise over a tile with the focus of the keyboard");
  await page.mouse.move(5, 460);
  await page.waitForTimeout(1300);
  assert.equal(await height(), 130, "the lamp stays up over the focus, though the mouse is on the paper");
});

test("every word on the paper keeps 4.5 to 1 where the shade is darkest, at each place of the lamp", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-lamp]");
  const least = [];
  for (const [x, y] of PLACES) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(900);
    least.push(await page.evaluate(() => {
      const part = (value) => ((value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      const light = ([r, g, b]) => 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b);
      const drawing = document.querySelector("body > .formed-shade");
      const copy = Object.assign(document.createElement("canvas"), { width: drawing.width / 2, height: drawing.height / 2 }).getContext("2d");
      copy.fillStyle = "#fff";
      copy.fillRect(0, 0, copy.canvas.width, copy.canvas.height);
      copy.drawImage(drawing, 0, 0, copy.canvas.width, copy.canvas.height);
      const { data } = copy.getImageData(0, 0, copy.canvas.width, copy.canvas.height);
      let paper = 1;
      for (let at = 0; at < data.length; at += 4) paper = Math.min(paper, light(data.subarray(at, at + 3)));
      const inks = [...document.querySelectorAll("body > header a, .blank, main h2, main p")].filter((node) => node.checkVisibility() && !node.closest(".sticker")).map((node) => {
        copy.fillStyle = getComputedStyle(node).color;
        copy.fillRect(0, 0, 1, 1);
        return light(copy.getImageData(0, 0, 1, 1).data);
      });
      return (paper + 0.05) / (Math.max(...inks.filter((ink) => ink < 0.5)) + 0.05);
    }));
  }
  t.diagnostic(`the lowest contrast of a word: ${Math.min(...least).toFixed(1)} to 1`);
  assert.ok(Math.min(...least) >= 4.5, `${least.map((ratio) => ratio.toFixed(2)).join(", ")} to 1`);
});

test("what is pressed into the paper keeps its shade under the lamp, on the page of each small thing", async (t) => {
  const page = await open(t);
  await page.goto(new URL("/labs/", home).href);
  const pages = await page.locator('main a[href^="/labs/"]').evaluateAll((links) => [...new Set(links.map(({ pathname }) => pathname))]);
  const flat = [];
  let hollows = 0;
  for (const address of pages) {
    await page.goto(new URL(address, home).href);
    await page.waitForTimeout(400);
    const shades = await page.evaluate(() => [...document.querySelectorAll("main .formed")].filter((node) => node.checkVisibility() && Number(getComputedStyle(node).getPropertyValue("--thejase-formed-now")) < 0).map((node) => [node.className, getComputedStyle(node).boxShadow]));
    hollows += shades.length;
    flat.push(...shades.filter(([, shade]) => shade === "none").map(([name]) => `${address}: ${name}`));
  }
  assert.ok(hollows >= 2, `only ${hollows} hollows were found`);
  assert.deepEqual(flat, []);
});
