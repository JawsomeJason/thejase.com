import assert from "node:assert/strict";
import { test } from "node:test";
import { home, inBrowser } from "./in-browser.mjs";
import { readFileSync } from "node:fs";
import path from "node:path";
import { colorOf, inkIn, inksOf, onScreen, sceneOf } from "../src/site/ink.ts";

/** What each logo that can be seen at rest is made of. A tile that is not shown has no look to ask for: Firefox answers no style query inside display: none. */
const logosAtRest = (page) => page.evaluate(() => {
  const logos = [...document.querySelectorAll(".tile:not(.held) > .stack:not(.is-pulled) .inner > .company-logo")].filter((logo) => logo.checkVisibility());
  return Object.fromEntries(logos.map((logo) => [logo.id.replace("logo-", ""), getComputedStyle(logo).maskImage.includes("url(") ? "in the weave" : getComputedStyle(logo).maskImage === "none" ? "flat" : "whole ink"]));
});
const everyLogo = (state) => (logos) => Object.values(logos).every((is) => is === state);
const settled = async (page, state) => {
  let logos;
  for (let left = 40; left && !(logos && Object.keys(logos).length && everyLogo(state)(logos)); left--) { logos = await logosAtRest(page); await page.waitForTimeout(100); }
  return logos;
};

for (const engine of ["chromium", "webkit", "firefox"]) {
  test(`${engine}: every logo at rest on the page of the tile is printed, also after another company is chosen`, async () => {
    const [seen] = await inBrowser(engine, ["/design-system/tile/"], async (page, address) => {
      await page.goto(home + address);
      const found = [await settled(page, "in the weave")];
      const companies = page.locator(".card.live input[name=company]");
      for (let at = 0; at < await companies.count(); at++) { await companies.nth(at).check({ force: true }); found.push(await settled(page, "in the weave")); }
      return found;
    });
    assert.equal(seen.length, 4, "the page starts with a company and offers three");
    for (const logos of seen) assert.deepEqual(logos, Object.fromEntries(Object.keys(logos).map((name) => [name, "in the weave"])));
    assert.deepEqual(seen.slice(1).map((logos) => Object.keys(logos).length), [3, 3, 3]);
    assert.deepEqual([...new Set(seen.flatMap(Object.keys))].sort(), ["diy-network", "hgtv", "nerdwallet", "one-kings-lane", "unicycle"]);
  });

  test(`${engine}: a logo keeps its threads when the picture of the paper never comes`, async () => {
    const [logos] = await inBrowser(engine, ["/design-system/tile/"], async (page, address) => {
      await page.route(/cloth[^/]*\.webp/, (route) => route.abort());
      await page.goto(home + address);
      await page.waitForTimeout(500);
      return logosAtRest(page);
    });
    assert.equal(Object.keys(logos).length, 3);
    assert.ok(everyLogo("in the weave")(logos), JSON.stringify(logos));
  });
}

const source = (file) => readFileSync(path.join(import.meta.dirname, "..", file), "utf8");
const HOURS = [["rgb(255 255 255)", "light"], ["rgb(224 224 224)", "light"], ["rgb(206 206 206)", "light"], ["rgb(150 150 150)", "light"], ["rgb(128 128 128)", "dark"], ["rgb(107 107 107)", "dark"], ["rgb(57 57 57)", "dark"]];   // noon, the light without a clock, a sun of 5 degrees, dusk before and after the turn, later, and the night
/** What paints each logo in each of these lights, and what the module says. They may differ by the rounding of a screen. */
const scene = sceneOf(source("src/styles/thejase/tokens.css")), COMPANIES = [...source("src/site/brands.ts").matchAll(/"?([\w-]+)"?: \{ color: "(#[0-9a-f]{6})"/g)];
const paintedInks = (page, hours) => page.evaluate((hours) => {
  const dot = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  return hours.map(([hour, scheme]) => {
    document.documentElement.style.setProperty("--thejase-light-color", hour);
    document.documentElement.style.colorScheme = scheme;
    return Object.fromEntries([...document.querySelectorAll(".tile[data-brand] .inner > .company-logo")].map((logo) => {
      dot.fillStyle = getComputedStyle(logo).color;
      dot.fillRect(0, 0, 1, 1);
      return [logo.closest(".tile").id, [...dot.getImageData(0, 0, 1, 1).data].slice(0, 3)];
    }));
  });
}, hours);
const faultsOf = (painted) => HOURS.flatMap(([hour, scheme], k) => COMPANIES.flatMap(([, name, color]) => {
  const part = colorOf(`#${hour.match(/\d+/g).map((n) => Number(n).toString(16).padStart(2, "0")).join("")}`), want = onScreen(inkIn(inksOf(colorOf(color), scene), part, scheme === "dark")).map((one) => 255 * one), got = painted[k][name];
  return got?.every((part, at) => Math.abs(part - want[at]) <= 1.5) ? [] : [`${name} at ${hour} is ${got}, and the module says ${want.map(Math.round)}`];
}));

for (const engine of ["chromium", "webkit", "firefox"]) test(`${engine}: the page paints the ink that the module says, at each hour, and a second source of a color fails`, async () => {
  const [[right, wrong]] = await inBrowser(engine, ["/"], async (page, address) => {
    await page.goto(home + address);
    const right = await paintedInks(page, HOURS);
    await page.addStyleTag({ content: "#kickstarter .company-logo { color: #0f7a40 !important }" });
    return [right, await paintedInks(page, HOURS)];
  });
  assert.deepEqual(faultsOf(right), []);
  assert.equal(faultsOf(wrong).length, HOURS.length, "red: a logo with a color of its own");
});

const LATER_MS = 10_000;
const LEAST_SEEN = 2;   // levels of 255. The sheet of the light takes the place of the CSS after the paint, and rounds a little differently
const FIRST_WINDOW = ["humu", "unicycle", "kickstarter", "nerdwallet"];

/** The mean color of each logo's ink in a picture of the window. The ink is where the logo is darkest, and at night where it is lightest, so the paper beside it does not count. */
const inksIn = (page, picture, boxes, isNight) => page.evaluate(async ({ picture, boxes, isNight }) => {
  const image = new Image();
  image.src = `data:image/png;base64,${picture}`;
  await image.decode();
  const { width, height } = image, scale = width / innerWidth, canvas = new OffscreenCanvas(width, height).getContext("2d");
  canvas.drawImage(image, 0, 0);
  return Object.fromEntries(Object.entries(boxes).map(([name, [x, y, wide, high]]) => {
    const { data } = canvas.getImageData(...[x, y, wide, high].map((v) => Math.round(v * scale))), dots = [];
    for (let i = 0; i < data.length; i += 4) dots.push([data[i], data[i + 1], data[i + 2]]);
    const dark = dots.sort((a, b) => (isNight ? -1 : 1) * (a[0] + a[1] + a[2] - b[0] - b[1] - b[2])).slice(0, Math.ceil(dots.length / 8));
    return [name, [0, 1, 2].map((part) => dark.reduce((sum, dot) => sum + dot[part], 0) / dark.length)];
  }));
}, { picture, boxes, isNight });

for (const [hour, scheme] of [[], HOURS[2], HOURS[6]]) test(`chromium: no logo changes its color between the first painted frame and ten seconds later, ${!hour ? "without a clock" : scheme === "dark" ? "at night" : "at the end of a day"}`, async (t) => {
  const [[first, later, at]] = await inBrowser("chromium", ["/"], async (page, address) => {
    /* As the head does with the clock: the hour stands on <html> before the first paint. */
    if (hour) await page.addInitScript(([hour, scheme]) => new MutationObserver((_, watch) => { if (document.documentElement) { document.documentElement.style.setProperty("--thejase-light-color", hour); document.documentElement.style.colorScheme = scheme; watch.disconnect(); } }).observe(document, { childList: true }), [hour, scheme]);
    const devtools = await page.context().newCDPSession(page), frames = [];
    await devtools.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    devtools.on("Page.screencastFrame", ({ data, metadata, sessionId }) => { frames.push([metadata.timestamp * 1000, data]); devtools.send("Page.screencastFrameAck", { sessionId }).catch(() => {}); });
    await devtools.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });
    await page.goto(home + address, { waitUntil: "commit" });
    await page.waitForTimeout(LATER_MS);
    const boxes = await page.evaluate((names) => Object.fromEntries(names.map((name) => { const { x, y, width, height } = document.querySelector(`#${name} .inner > .company-logo`).getBoundingClientRect(); return [name, [x, y, width, height]]; })), FIRST_WINDOW);
    const last = (await page.screenshot()).toString("base64");
    const start = await page.evaluate(() => performance.timeOrigin);
    for (const [at, frame] of frames) {
      const inks = await inksIn(page, frame, boxes, scheme === "dark");
      if (scheme === "dark" ? inks.kickstarter[1] > 90 && inks.kickstarter[1] < 240 : inks.kickstarter[0] < 200) return [inks, await inksIn(page, last, boxes, scheme === "dark"), at - start];   // the first frame that is no empty page
    }
    return [];
  });
  assert.ok(first, "a frame with the logos was painted");
  assert.ok(at < LATER_MS / 2, `the first frame with logos came after ${Math.round(at)} ms, so it says nothing about a change`);
  const changed = FIRST_WINDOW.map((name) => [name, Math.max(...first[name].map((part, at) => Math.abs(part - later[name][at])))]);
  t.diagnostic(`first frame with logos after ${Math.round(at)} ms`);
  t.diagnostic(changed.map(([name, by]) => `${name} ${by.toFixed(1)}`).join(", "));
  for (const [name, by] of changed) assert.ok(by <= LEAST_SEEN, `${name} changes by ${by.toFixed(1)} levels: ${first[name].map(Math.round)} is ${later[name].map(Math.round)} later`);
});
