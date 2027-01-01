import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import playwright from "playwright";
import sharp from "sharp";
import { home, PAGES } from "./in-browser.mjs";

const FRAMES = path.join(import.meta.dirname, "../dist/design-system/frames");
const PLACES = [[500, 640], [60, 480], [950, 890], [1425, 385]];
const open = async (t, { args = ["--use-angle=metal"], ...options } = {}) => {
  const browser = await playwright.chromium.launch({ args });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...options });
  await page.goto(home);
  return page;
};

test("the sun turns the shades of the page and no shade in a picture", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-sun]");
  const pictures = new Set(), papers = new Set();
  for (const [x, y] of PLACES) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(900);
    const { picture, paper } = await page.evaluate(() => {
      const partsOf = (root) => [...root.querySelectorAll("*")].flatMap((node) => [node, ...(node.shadowRoot ? partsOf(node.shadowRoot) : [])]);
      const shades = [...document.querySelectorAll(".tile:not(.held, :hover) .screen")].flatMap((screen) => [screen, ...partsOf(screen)]).map((node) => { const { boxShadow, filter } = getComputedStyle(node); return boxShadow + filter + getComputedStyle(node).getPropertyValue("--thejase-light-azimuth"); });
      const drawing = document.querySelector("body > .relief-shade"), copy = Object.assign(document.createElement("canvas"), { width: 160, height: 100 }).getContext("2d");
      copy.drawImage(drawing, 0, 0, drawing.width, innerHeight * (drawing.width / drawing.offsetWidth), 0, 0, 160, 100);
      return { picture: [...new Set(shades)].sort().join(), paper: copy.getImageData(0, 0, 160, 100).data.join() };
    });
    pictures.add(picture);
    papers.add(paper);
  }
  assert.equal(papers.size, PLACES.length, "the shades of the page do not follow the mouse");
  assert.equal(pictures.size, 1, "a shade in a picture follows the mouse");
});

test("no page breaks under the sun, and no shade in the interface of a company follows it", async (t) => {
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
      return [...new Set([...document.querySelectorAll("[data-slot]")].flatMap(partsOf).map((node) => getComputedStyle(node).getPropertyValue("--thejase-light-azimuth")).filter(Boolean))].join();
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

for (const [name, options, isDrawn] of [["without a graphics card", { args: [] }, false], ["with reduced motion", { reducedMotion: "reduce" }, true], ["on a phone", { hasTouch: true, isMobile: true }, true]])
  test(`the shades stand still ${name}`, async (t) => {
    const page = await open(t, options);
    await page.waitForTimeout(2500);
    assert.equal(await page.locator("body > .relief-shade").count(), isDrawn ? 1 : 0);
    const look = () => page.evaluate(() => {
      const drawing = document.querySelector("body > .relief-shade");
      if (!drawing) return getComputedStyle(document.querySelector("#unicycle"), "::before").boxShadow;
      const copy = new OffscreenCanvas(160, 100).getContext("2d");
      copy.drawImage(drawing, 0, 0, drawing.width, innerHeight * (drawing.width / drawing.offsetWidth), 0, 0, 160, 100);
      return copy.getImageData(0, 0, 160, 100).data.join();
    });
    const before = await look();
    assert.ok(before !== "none" && new Set(before.split(",")).size > 3, "a tile throws no shade");
    await page.mouse.move(700, 640);
    await page.waitForTimeout(900);
    assert.equal(await look(), before, "the shades move");
  });

test("every word on the paper keeps 4.5 to 1 where the shade is darkest, at each place of the sun", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-sun]");
  const part = (value) => ((value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  const light = ([r, g, b]) => 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b);
  const words = await page.evaluate(() => [...document.querySelectorAll("body > header a, body > header span, main h2, main p")]
    .filter((node) => node.checkVisibility() && !node.closest(".sticker, .tile") && node.getBoundingClientRect().bottom < innerHeight)
    .map((node) => {
      const pen = document.createElement("canvas").getContext("2d"), { left, top, right, bottom } = node.getBoundingClientRect();
      pen.fillStyle = getComputedStyle(node).color;
      pen.fillRect(0, 0, 1, 1);
      return { ink: [...pen.getImageData(0, 0, 1, 1).data], left, top, right, bottom, text: node.textContent };
    }));
  assert.ok(words.some(({ text }) => text.includes("Design engineer")), "the palest word is not here, so this proves nothing");
  /* The paper as the screen shows it, with no word on it. */
  await page.addStyleTag({ content: "body > header *, main h2, main p, main p * { color: #0000 !important; text-decoration-color: #0000 !important } body > header *::after { opacity: 0 !important }" });
  const least = [];
  for (const [x, y] of PLACES) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(900);
    const { data, info } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    least.push(Math.min(...words.map(({ ink, left, top, right, bottom }) => {
      let paper = 1;
      for (let down = Math.floor(top); down < bottom; down++) for (let along = Math.floor(left); along < right; along++) { const at = (down * info.width + along) * 3; paper = Math.min(paper, light(data.subarray(at, at + 3))); }
      return (paper + 0.05) / (light(ink) + 0.05);
    })));
  }
  t.diagnostic(`the lowest contrast of a word: ${Math.min(...least).toFixed(1)} to 1`);
  assert.ok(least.every((one) => one >= 4.5), `${least.map((one) => one.toFixed(2)).join(", ")} to 1`);
});

test("what is pressed into the paper keeps its shade under the sun, on the page of each small thing", async (t) => {
  const page = await open(t);
  await page.goto(new URL("/labs/", home).href);
  const pages = await page.locator('main a[href^="/labs/"]').evaluateAll((links) => [...new Set(links.map(({ pathname }) => pathname))]);
  const flat = [];
  let hollows = 0;
  for (const address of pages) {
    await page.goto(new URL(address, home).href);
    await page.waitForTimeout(400);
    const shades = await page.evaluate(() => [...document.querySelectorAll("main *")].filter((node) => getComputedStyle(node).getPropertyValue("--thejase-relief") === "swollen" && node.checkVisibility() && Number(getComputedStyle(node, "::before").getPropertyValue("--thejase-relief-now")) < 0).map((node) => [node.className, getComputedStyle(node, "::before").boxShadow]));
    hollows += shades.length;
    flat.push(...shades.filter(([, shade]) => shade === "none").map(([name]) => `${address}: ${name}`));
  }
  assert.ok(hollows >= 2, `only ${hollows} hollows were found`);
  assert.deepEqual(flat, []);
});

test("each thing is lit from the side where the mouse is, also far from the middle of the window", async (t) => {
  const browser = await playwright.chromium.launch({ args: ["--use-angle=metal"] });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 }), PINS = [150, 600, 1050].flatMap((x) => [120, 450, 780].map((y) => [x, y]));
  await page.addInitScript((pins) => addEventListener("DOMContentLoaded", () => {
    document.body.innerHTML = pins.map(([x, y]) => `<div class="tile" style="position:absolute;left:${x - 30}px;top:${y - 30}px;inline-size:60px;block-size:60px;border-radius:50%;--thejase-relief-shape:plain;pointer-events:none"></div>`).join("");
    document.body.style.cssText = "min-height:900px;isolation:isolate;margin:0";
    document.documentElement.style.cssText = "--thejase-paper-light:none;--thejase-paper-grain:none;--thejase-paper-hour:none;--thejase-color-background:#aaa";
  }), PINS);
  await page.goto(home);
  await page.waitForSelector("[data-sun]");
  const faults = [];
  for (const [x, y] of [[600, 450], [150, 450], [380, 280], [1050, 120], [820, 700]]) {
    await page.mouse.move(x - 5, y);
    await page.mouse.move(x, y);
    await page.waitForTimeout(1300);
    const { data, info } = await sharp(await page.screenshot()).greyscale().raw().toBuffer({ resolveWithObject: true });
    for (const [left, top] of PINS) {
      const far = Math.hypot(x - left, y - top);
      let [east, south, all] = [0, 0, 0];
      for (let j = -110; j < 110; j++) for (let i = -110; i < 110; i++) {
        const away = Math.hypot(i + 0.5, j + 0.5);
        if (away < 62 || away > 108) continue;
        const dark = 170 - data[((top * 2 + j) * info.width + left * 2 + i) * info.channels];
        [east, south, all] = [east + (dark * i) / away, south + (dark * j) / away, all + Math.abs(dark)];
      }
      if (far < 40) { if (Math.hypot(east, south) > all / 6) faults.push(`the pin under the mouse at ${x}, ${y} is lit from a side`); continue; }
      const off = ((((Math.atan2(south, east) - Math.atan2(top - y, left - x)) * 180) / Math.PI + 540) % 360) - 180;
      if (Math.abs(off) > 5) faults.push(`mouse at ${x}, ${y}, pin at ${left}, ${top}: ${off.toFixed(0)} degrees off`);
    }
  }
  assert.deepEqual(faults, []);
});

const MAP_PX = 4, JUMP = 7;
for (const dots of [1, 2]) test(`where the corner of a tile meets the next tile, no step of the map is seen, at ${dots} dots a px`, async (t) => {
  const page = await open(t, { viewport: { width: 1151, height: 1063 }, deviceScaleFactor: dots });
  await page.waitForSelector("[data-sun]");
  await page.addStyleTag({ content: ":root{--thejase-paper-grain:none!important;--thejase-paper-light:none!important}.tile>*,.page-header,main h2,main p{visibility:hidden!important}.tile{pointer-events:none!important}" });
  const box = (brand) => page.locator(`.tile[data-brand="${brand}"]`).boundingBox(), wallet = await box("nerdwallet"), wheel = await box("brightwheel");
  const round = parseFloat(await page.locator('.tile[data-brand="brightwheel"]').evaluate((tile) => getComputedStyle(tile).borderTopLeftRadius)), found = [];
  for (const [name, own, x, y] of [["NerdWallet", wallet, wallet.x + wallet.width, wallet.y], ["brightwheel", wheel, wheel.x, wheel.y]]) for (const [right, down] of [[640, 560], [300, 760], [1000, 900], [500, 300]]) {
    await page.mouse.move(right - 5, down);
    await page.mouse.move(right, down);
    await page.waitForTimeout(1200);
    const [left, top] = [Math.round(x) - 34, Math.round(y) - 22];
    const { data, info } = await sharp(await page.screenshot({ clip: { x: left, y: top, width: 68, height: 56 } })).greyscale().raw().toBuffer({ resolveWithObject: true });
    const at = (i, j) => data[(j * info.width + i) * info.channels];
    const isBetween = (i, j) => {
      const [across, below] = [left + (i + 0.5) / dots, top + (j + 0.5) / dots], [a, b] = [Math.abs(across - own.x - own.width / 2) - own.width / 2 + round, Math.abs(below - own.y - own.height / 2) - own.height / 2 + round];
      const away = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - round;
      return away > 2 && away < 14;
    };
    const isLine = (place) => (((place - MAP_PX / 2) % MAP_PX) + MAP_PX) % MAP_PX === 0;
    let [onMap, elsewhere] = [0, 0];
    for (let j = 1; j < info.height - 2; j++) for (let i = 1; i < info.width - 2; i++) for (const [a, b, place] of [[1, 0, left + (i + 1) / dots], [0, 1, top + (j + 1) / dots]]) {
      if (!isBetween(i, j) || !isBetween(i + a, j + b)) continue;
      const jump = Math.abs(at(i, j) - at(i + a, j + b)), beside = Math.max(Math.abs(at(i - a, j - b) - at(i, j)), Math.abs(at(i + a, j + b) - at(i + 2 * a, j + 2 * b)));
      if (jump > JUMP && jump > 2 * beside) { if (isLine(place)) onMap++; else elsewhere++; }
    }
    found.push([`${name}, mouse at ${right}, ${down}`, onMap, elsewhere]);
  }
  t.diagnostic(found.map(([, onMap, elsewhere]) => `${onMap}/${elsewhere}`).join(" "));
  const sum = (part) => found.reduce((all, one) => all + one[part], 0);
  assert.ok(sum(1) * 2 < sum(2), `${sum(1)} sharp dots lie on the lines of the map, and ${sum(2)} elsewhere`);
});

test("the light follows the mouse on the way home from the contact page, and waits while somebody types", async (t) => {
  const page = await open(t);
  await page.goto(new URL("/contact/", home).href);
  await page.goto(home);
  await page.waitForSelector("[data-sun]");
  await page.waitForTimeout(600);
  await page.locator(".yours textarea").focus();
  const place = () => page.evaluate(() => document.documentElement.dataset.sun);
  await page.keyboard.type("a");
  await page.mouse.move(500, 450);
  assert.notEqual(await place(), "mouse", "the light moves while somebody types");
  await page.waitForTimeout(1400);
  await page.mouse.move(520, 450);
  await page.waitForTimeout(200);
  assert.equal(await place(), "mouse", "a field with the focus holds the light, though nobody types");
});

test("every tile answers the sun", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-sun]");
  /* How much darker the paper is on the right of each tile than on its left, 3 px from its edge, where the slope of the edge lies. */
  const balance = () => page.evaluate(() => {
    const drawing = document.querySelector("body > .relief-shade"), ratio = drawing.width / drawing.offsetWidth;
    const darkness = (x, y, high) => {
      const copy = new OffscreenCanvas(1, 20).getContext("2d");
      copy.fillStyle = "#fff";
      copy.fillRect(0, 0, 1, 20);
      copy.drawImage(drawing, x * ratio, y * ratio, 2 * ratio, high * ratio, 0, 0, 1, 20);
      return copy.getImageData(0, 0, 1, 20).data.reduce((sum, one, i) => sum + (i % 4 === 0 ? 255 - one : 0), 0) / 20;
    };
    return Object.fromEntries([...document.querySelectorAll(".tile:not([data-neighbor])")].map((tile) => [tile.id, tile.getBoundingClientRect()]).filter(([, box]) => box.top > 0 && box.bottom < innerHeight).map(([id, box]) => {
      const [top, high] = [box.top + scrollY + box.height / 4, box.height / 2];
      return [id, darkness(box.right + 2, top, high) - darkness(box.left - 4, top, high)];
    }));
  });
  const seen = [];
  for (const [x, y] of [[2, 450], [1438, 450]]) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(1500);
    seen.push(await balance());
  }
  const names = Object.keys(seen[0]);
  assert.ok(names.length > 3, "too few tiles are in view");
  assert.deepEqual(names.filter((id) => seen[0][id] - seen[1][id] < 4), [], `these tiles do not answer the lamp: ${JSON.stringify(seen)}`);
});

test("the shade points away from the sun on the screen, however far a thing is turned", async (t) => {
  const browser = await playwright.chromium.launch({ args: ["--use-angle=metal"] });
  t.after(() => browser.close());
  const faults = [];
  await Promise.all([false, true].map(async (isSmall) => {
    for (const turn of [0, 5, -8]) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 2 });
      /* A round thing alone on the page: it has no side of its own, so only the light decides where the shade is. */
      await page.addInitScript(([turn, isSmall]) => addEventListener("DOMContentLoaded", () => {
        document.body.innerHTML = `<div style="position:absolute;left:440px;top:340px;inline-size:120px;block-size:120px;--thejase-thing-turn:${turn}deg;rotate:var(--thejase-thing-turn)">${isSmall ? '<button style="all:unset;position:absolute;inset:0"><i style="--thejase-relief:swollen;position:absolute;isolation:isolate;inset:0;border-radius:50%"></i></button>' : '<div style="--thejase-relief:swollen;position:absolute;isolation:isolate;inset:0;border-radius:50%"></div>'}</div><footer style="position:absolute;top:800px"></footer>${isSmall ? '<div class="formed" style="position:absolute;left:10px;top:740px;inline-size:40px;block-size:40px"></div>' : ""}`;
        document.body.style.cssText = "min-height:800px;isolation:isolate";
        document.documentElement.style.cssText = "--thejase-paper-light:none;--thejase-paper-grain:none;--thejase-color-background:#fff";
      }), [turn, isSmall]);
      await page.goto(home);
      await page.waitForTimeout(1200);
      for (const [x, y] of [[100, 100], [900, 150], [850, 700]]) {
        await page.mouse.move(x - 5, y);
        await page.mouse.move(x, y);
        await page.waitForTimeout(1300);
        const { data, info } = await sharp(await page.screenshot()).greyscale().raw().toBuffer({ resolveWithObject: true });
        let [east, south] = [0, 0];
        for (let j = 0; j < info.height; j++) for (let i = 0; i < info.width; i++) {
          const [across, down] = [(i + 0.5) / 2 - 500, (j + 0.5) / 2 - 400], away = Math.hypot(across, down);
          if (away < 61 || away > 100) continue;
          const dark = 255 - data[(j * info.width + i) * info.channels];
          east += (dark * across) / away;
          south += (dark * down) / away;
        }
        const off = ((((Math.atan2(south, east) - Math.atan2(400 - y, 500 - x)) * 180) / Math.PI + 540) % 360) - 180;
        if (Math.abs(off) > 1) faults.push(`${isSmall ? "a small part" : "a thing"} turned ${turn} with the mouse at ${x}, ${y}: ${off.toFixed(1)} degrees off`);
      }
      await page.close();
    }
  }));
  assert.deepEqual(faults, []);
});

test("under a sun over its middle no side of a tile outshines the other, and a far shade is longer than a near one", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-sun]");
  await page.evaluate(() => { document.documentElement.style.cssText = "--thejase-color-background:#888;--thejase-paper-grain:none;--thejase-paper-light:none;--thejase-light-size:2deg;--thejase-light-share:0.6"; dispatchEvent(new Event("look")); });
  await page.addStyleTag({ content: "body *:not(.relief-shade) { visibility: hidden !important; pointer-events: none !important }" });
  const { x, y, width, height } = await page.locator("#clover-health").boundingBox();
  const middle = [x + width / 2, y + height / 2];
  const line = async (from, step, across) => {   // the light on a line that leaves the tile, one step for each px
    const { data, info } = await sharp(await page.screenshot()).greyscale().raw().toBuffer({ resolveWithObject: true });
    return Array.from({ length: 40 }, (_, i) => data[Math.floor(from[1] + (across ? 0 : (i - 12) * step)) * info.width * info.channels + Math.floor(from[0] + (across ? (i - 12) * step : 0)) * info.channels]);
  };
  const sides = async () => [await line([x, middle[1]], -1, true), await line([x + width - 1, middle[1]], 1, true)];
  await page.mouse.move(...middle);
  await page.waitForTimeout(1800);
  const [left, right] = await sides(), apart = Math.max(...left.map((value, i) => Math.abs(value - right[i])));
  assert.ok(apart <= 4, `with the sun over its middle the two sides differ by ${apart} of 255`);
  await page.mouse.move(x + width - 10, middle[1]);
  await page.waitForTimeout(1800);
  const [, high] = await sides();
  await page.mouse.move(x - 400, middle[1]);
  await page.waitForTimeout(1800);
  const [near, far] = await sides();
  const shadeOf = (light) => light.findLastIndex((value) => value < light[0] - 5) + 1;
  assert.ok(shadeOf(far) >= shadeOf(high) + 6, `the shade is ${shadeOf(far)} px long with the mouse far away, and ${shadeOf(high)} with the mouse near`);
  assert.ok(Math.max(...near.slice(0, 20)) > near.at(-1), "the edge next to the sun is not brighter than the paper beyond its glow");
});

test("no line runs along the step of a stepped tile under the lowest sun", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-sun]");
  await page.evaluate(() => { document.documentElement.style.cssText = "--thejase-paper-grain:none;--thejase-paper-light:none;--thejase-light-lowest:15deg"; dispatchEvent(new Event("look")); });
  await page.addStyleTag({ content: "body * { pointer-events: none !important }" });   // no tile may open under the mouse
  const faults = [], tiles = page.locator(".tile[data-neighbor]");
  assert.ok(await tiles.count(), "no stepped tile to look at");
  const lineOf = async (x, y) => {   // how much lighter the edge is than the tile and the paper beside it
    const { data, info } = await sharp(await page.screenshot({ clip: { x, y: y - 12, width: 1, height: 24 } })).greyscale().raw().toBuffer({ resolveWithObject: true });
    const down = Array.from({ length: info.height }, (_, at) => data[at * info.width * info.channels]), part = info.height / 24;
    return Math.max(...down.slice(6 * part, 18 * part)) - Math.max(...down.slice(0, 5 * part), ...down.slice(19 * part));
  };
  for (const tile of await tiles.all()) {
    const step = await tile.evaluate((node) => {
      const probe = node.appendChild(document.createElement("i")), size = (name) => `max(var(--thejase-tile-${name}), -1 * var(--thejase-tile-${name}))`;
      probe.style.cssText = `position:absolute;visibility:hidden;--thejase-tile-across:inherit;--thejase-tile-down:inherit;inline-size:${size("across")};block-size:${size("down")}`;
      const box = node.getBoundingClientRect(), { width: across, height: down } = probe.getBoundingClientRect();
      probe.remove();
      const isLeft = node.matches("[data-neighbor=top-left], [data-neighbor=bottom-left]"), isTop = node.matches("[data-neighbor=top-left], [data-neighbor=top-right]");
      return { from: isLeft ? box.left : box.right - across, across, y: isTop ? box.top + down : box.bottom - down, out: isTop ? -1 : 1 };
    });
    const moved = await page.evaluate((by) => { const before = scrollY; scrollBy({ top: by, behavior: "instant" }); return scrollY - before; }, step.y - 450);
    step.y -= moved;
    /* Close to the lamp the paper is as light as such a line, so the look goes to the dark end. */
    for (const [lamp, look] of [[0, 0.7], [1, 0.4]]) {
      await page.mouse.move(step.from + step.across * lamp, step.y + step.out * 10);
      await page.waitForTimeout(1300);
      const line = await lineOf(Math.round(step.from + step.across * look), Math.round(step.y));
      if (line > 4) faults.push(`${await tile.getAttribute("id")} with the mouse at ${lamp ? "the right" : "the left"} end of its step: a line ${line} of 255 lighter than what is beside it`);
    }
  }
  assert.deepEqual(faults, []);
});

test("a tile that closes while the window cuts it leaves no color on the paper, with reduced motion", async (t) => {
  const page = await open(t, { reducedMotion: "reduce", viewport: { width: 1151, height: 700 } });
  await page.waitForSelector("[data-sun]");
  /* The edge of a letter is no paper. Chromium draws it in one of two ways, 15 of 255 apart, and changes between them by itself after the tile has closed. So the logo is out of the pictures, and its style is compared instead. */
  await page.addStyleTag({ content: "html.is-measured #pagerduty .company-logo { visibility: hidden }" });
  await page.evaluate(() => { window.pulledAt = 0; addEventListener("pull", () => { window.pulledAt = performance.now(); }); });
  /* The page draws a tile for a moment longer after it has closed, and that would hide a color that it leaves. So the tile is at rest when no "pull" has come for a quarter of a second. */
  const QUIET_MS = 250, restsAt = (pull) => page.waitForFunction(([pull, quiet]) => {
    const tile = document.querySelector("#pagerduty");
    return Number(getComputedStyle(tile).getPropertyValue("--thejase-pull")) === pull && !tile.getAnimations({ subtree: true }).length && performance.now() - window.pulledAt > quiet;
  }, [pull, QUIET_MS]);
  const to = (top) => page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), top);
  const { x, y, width, height } = await page.locator("#pagerduty").boundingBox();
  const look = async () => {
    await page.evaluate(() => { document.documentElement.classList.add("is-measured"); return new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))); }); });
    const picture = await sharp(await page.screenshot({ clip: { x, y: 140, width, height } })).greyscale().raw().toBuffer();
    await page.evaluate(() => document.documentElement.classList.remove("is-measured"));
    return picture;
  };
  const logo = () => page.locator("#pagerduty .company-logo").evaluate((node) => { const { color, opacity, transform, filter } = getComputedStyle(node); return { color, opacity, transform, filter }; });
  await page.mouse.move(1149, 2);
  await to(y - 150);
  await restsAt(0);
  const before = await look(), logoBefore = await logo();
  await page.mouse.move(x + 60, 200);
  await restsAt(1);
  assert.notDeepEqual(await look(), before, "the tile did not open");
  await to(y + height - 100);
  await page.mouse.move(1149, 2);
  await restsAt(0);
  await to(y - 150);
  const after = await look(), most = before.reduce((found, value, at) => Math.max(found, Math.abs(value - after[at])), 0);
  assert.ok(most <= 3, `the paper looks different after the tile has closed: ${most} of 255`);
  assert.deepEqual(await logo(), logoBefore, "the logo does not go back");
});

test("the drawing reaches the top edge of a page of any length", async (t) => {
  const page = await open(t);
  await page.goto(new URL("/labs/foil/", home).href);
  await page.waitForSelector("[data-sun]");
  const empty = await page.evaluate(async () => {
    const drawing = document.querySelector("body > .relief-shade"), code = document.querySelector("pre"), faults = [];
    const gl = drawing.getContext("webgl2");
    code.style.cssText = "box-sizing:border-box;overflow:hidden";
    for (let tall = 6000; tall < 6400; tall += 13) {
      code.style.blockSize = `${tall}px`;
      await new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))); });
      const [, foot, , high] = gl.getParameter(gl.SCISSOR_BOX);
      if (foot + high < drawing.height) faults.push(drawing.style.blockSize);
    }
    return faults;
  });
  assert.deepEqual(empty, []);
});

test("each example frame draws its shades without a script error, also one without a footer", async (t) => {
  const page = await open(t), wrong = [], frames = readdirSync(FRAMES, { recursive: true }).filter((file) => file.endsWith("index.html")).map((file) => `/design-system/frames/${file.replace("index.html", "")}`);
  page.on("pageerror", ({ message }) => wrong.push(`${new URL(page.url()).pathname}: ${message}`));
  assert.ok(frames.length, "no page is a frame, so this proves nothing");
  for (const address of frames) {
    await page.goto(home + address);
    await page.waitForTimeout(300);
  }
  assert.deepEqual(wrong, []);
});

test("a page that opens further down has the same still light at its top", async (t) => {
  const tops = [];
  for (const down of [0, 1500]) {
    const page = await open(t, { reducedMotion: "reduce" });
    await page.addInitScript((down) => document.addEventListener("readystatechange", () => scrollTo({ top: down, behavior: "instant" }), { once: true }), down);
    await page.reload();
    await page.waitForSelector("[data-sun=still]");
    await page.waitForTimeout(800);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(500);
    tops.push(await sharp(await page.screenshot()).greyscale().raw().toBuffer());
  }
  const most = tops[0].reduce((found, value, i) => Math.max(found, Math.abs(value - tops[1][i])), 0);
  assert.ok(most <= 2, `the shades differ by ${most} of 255`);
});

test("a tile can be a dome: its top is round, where a plateau is flat", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-sun]");
  await page.addStyleTag({ content: ":root { --thejase-paper-grain: none !important; --thejase-paper-light: none !important } body *:not(.relief-shade) { visibility: hidden !important; pointer-events: none !important }" });
  const { x, y, width, height } = await page.locator("#clover-health").boundingBox();
  await page.mouse.move(x - 300, y + height / 2);
  const steps = async (shape) => {
    await page.addStyleTag({ content: `.tile { --thejase-relief-shape: ${shape} !important }` });
    await page.evaluate(() => dispatchEvent(new Event("look")));
    await page.waitForTimeout(1500);
    const { data, info } = await sharp(await page.screenshot({ clip: { x: x + 20, y: y + height / 2, width: width - 40, height: 1 } })).greyscale().raw().toBuffer({ resolveWithObject: true });
    const line = Array.from({ length: info.width }, (_, i) => data[i * info.channels]);
    return Math.max(...line) - Math.min(...line);
  };
  const flat = await steps("plateau"), round = await steps("dome");
  assert.ok(flat <= 4 && round >= flat + 6, `the light changes by ${flat} over a plateau and by ${round} over a dome`);
});

test("a tile that is alone on its page is light toward the light and dark away from it", async (t) => {
  const page = await open(t);
  await page.goto(new URL("/design-system/materials/", home).href);
  await page.waitForSelector("[data-sun]");
  await page.addStyleTag({ content: ":root { --thejase-paper-grain: none !important; --thejase-paper-light: none !important } .trial .tile * { visibility: hidden !important }" });
  await page.evaluate(() => dispatchEvent(new Event("look")));
  await page.waitForTimeout(1500);
  const { x, y, width, height } = await page.locator(".trial .tile").boundingBox();
  const light = async (left, top) => { const { data } = await sharp(await page.screenshot({ clip: { x: left, y: top, width: 1, height: 1 } })).greyscale().raw().toBuffer({ resolveWithObject: true }); return data[0]; };
  const [left, right, top, flat] = [await light(x - 4, y + height / 2), await light(x + width + 4, y + height / 2), await light(x + width / 2, y - 4), await light(x + width / 2, y + height / 2)];
  assert.ok(left > flat + 3 && top > flat + 3 && right < flat - 10, `left ${left}, top ${top}, right ${right}, and the tile ${flat}`);
});
