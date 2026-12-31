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

test("the lamp turns the shades of the page and no shade in a picture", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-lamp]");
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

/* Without a graphics card CSS draws the shades. With reduced motion and on a phone the drawing is there too, under a lamp that stands still. */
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

test("the lamp hangs high over the paper, higher over a tile and highest over a small thing, and sinks again", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-lamp]");
  const height = () => page.locator("body > .relief-shade").evaluate((node) => Number(getComputedStyle(node).getPropertyValue("--thejase-light-now")));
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
      const drawing = document.querySelector("body > .relief-shade");
      const copy = Object.assign(document.createElement("canvas"), { width: drawing.width / 2, height: drawing.height / 2 }).getContext("2d");
      copy.drawImage(drawing, 0, 0, copy.canvas.width, copy.canvas.height);
      const { data } = copy.getImageData(0, 0, copy.canvas.width, copy.canvas.height);
      copy.fillStyle = getComputedStyle(document.body).backgroundColor;
      copy.fillRect(0, 0, 1, 1);
      const sheet = [...copy.getImageData(0, 0, 1, 1).data];
      /* The warm light over the page takes most at the foot of the window. A tile that is open has the color of its company, and its own test. */
      const LIGHT = [0xe6 / 255, 0xde / 255, 0xdb / 255];
      const words = [...document.querySelectorAll("body > header a, body > header span, .blank, main h1, main h2, main p")].filter((node) => node.checkVisibility() && !node.closest(".sticker, .tile"));
      return Math.min(...words.map((node) => {
        copy.fillStyle = getComputedStyle(node).color;
        copy.fillRect(0, 0, 1, 1);
        const ink = light(copy.getImageData(0, 0, 1, 1).data), box = node.getBoundingClientRect(), scale = copy.canvas.width / drawing.offsetWidth;
        /* The darkest paper anywhere behind the word. */
        const [left, right, top, bottom] = [box.left, box.right, box.top + scrollY, box.bottom + scrollY].map((one) => Math.round(one * scale));
        let paper = 1;
        for (let y = Math.max(0, top); y < Math.min(copy.canvas.height, bottom); y += 2) for (let x = Math.max(0, left); x < Math.min(copy.canvas.width, right); x += 2) {
          const at = (y * copy.canvas.width + x) * 4;
          if (data[at] < 128) paper = Math.min(paper, light(sheet.slice(0, 3).map((one, i) => one * (1 - data[at + 3] / 255) * LIGHT[i])));
        }
        return (paper + 0.05) / (ink + 0.05);
      }));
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
    const shades = await page.evaluate(() => [...document.querySelectorAll("main *")].filter((node) => getComputedStyle(node).getPropertyValue("--thejase-relief") === "swollen" && node.checkVisibility() && Number(getComputedStyle(node, "::before").getPropertyValue("--thejase-formed-now")) < 0).map((node) => [node.className, getComputedStyle(node, "::before").boxShadow]));
    hollows += shades.length;
    flat.push(...shades.filter(([, shade]) => shade === "none").map(([name]) => `${address}: ${name}`));
  }
  assert.ok(hollows >= 2, `only ${hollows} hollows were found`);
  assert.deepEqual(flat, []);
});

test("every tile answers the lamp", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-lamp]");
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

test("the shade points away from the lamp on the screen, however far a thing is turned", async (t) => {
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
        /* On paper without a light and a grain of its own, and with the drawn lamp: under the physical one the paper is brighter near the lamp, and that would count as a shade. */
        document.documentElement.style.cssText = "--thejase-paper-light:none;--thejase-paper-grain:none;--thejase-color-background:#fff;--thejase-lamp-model:drawn";
      }), [turn, isSmall]);
      await page.goto(home);
      await page.waitForSelector("[data-lamp]");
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
        if (Math.abs(off) > 1) faults.push(`${isSmall ? "a small part" : "a thing"} turned ${turn} with the lamp at ${x}, ${y}: ${off.toFixed(1)} degrees off`);
      }
      await page.close();
    }
  }));
  assert.deepEqual(faults, []);
});

test("under the physical lamp no side of a tile outshines the other from above its middle, and a far shade is longer than a near one", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-lamp]");
  /* A narrow and strong lamp over plain gray paper, so that every step of the light can be counted. */
  await page.evaluate(() => { document.documentElement.style.cssText = "--thejase-color-background:#888;--thejase-paper-grain:none;--thejase-paper-light:none;--thejase-lamp-size:6;--thejase-lamp-share:0.8"; dispatchEvent(new Event("look")); });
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
  assert.ok(apart <= 4, `with the lamp over the middle the two sides differ by ${apart} of 255`);
  await page.mouse.move(x - 70, middle[1]);
  await page.waitForTimeout(1800);
  const [near, far] = await sides();
  /* The rim is the darkest place, and the shade beyond it is paler. It ends where the light is back but for a tenth. */
  const shadeOf = (light) => { const out = light.slice(14), least = Math.min(...out), whole = Math.max(...out.slice(-6)); return out.findLastIndex((value) => value < whole - (whole - least) / 10) + 1; };
  assert.ok(shadeOf(far) >= shadeOf(right) + 6, `the shade is ${shadeOf(far)} px long with the lamp far away, and ${shadeOf(right)} with the lamp near`);
  assert.ok(Math.max(...near.slice(0, 12)) > near[16], "the edge next to the lamp is not brighter than the paper beside it");
});

test("no line runs along the step of a stepped tile under the lowest lamp", async (t) => {
  const page = await open(t);
  await page.waitForSelector("[data-lamp]");
  await page.evaluate(() => { document.documentElement.style.cssText = "--thejase-paper-grain:none;--thejase-paper-light:none;--thejase-lamp-height:60"; dispatchEvent(new Event("look")); });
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
      const probe = node.appendChild(document.createElement("i")), size = (name) => `max(var(--thejase-tiled-${name}), -1 * var(--thejase-tiled-${name}))`;
      probe.style.cssText = `position:absolute;visibility:hidden;--thejase-tiled-across:inherit;--thejase-tiled-down:inherit;inline-size:${size("across")};block-size:${size("down")}`;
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
      if (line > 4) faults.push(`${await tile.getAttribute("id")} with the lamp at ${lamp ? "the right" : "the left"} end of its step: a line ${line} of 255 lighter than what is beside it`);
    }
  }
  assert.deepEqual(faults, []);
});

test("a tile that closes while the window cuts it leaves no color on the paper, with reduced motion", async (t) => {
  const page = await open(t, { reducedMotion: "reduce", viewport: { width: 1151, height: 700 } });
  await page.waitForSelector("[data-lamp]");
  await page.waitForTimeout(800);
  const to = async (top) => { await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), top); await page.waitForTimeout(700); };
  const { x, y, width, height } = await page.locator("#pagerduty").boundingBox();
  const look = async () => sharp(await page.screenshot({ clip: { x, y: 140, width, height } })).greyscale().raw().toBuffer();
  await page.mouse.move(1149, 2);
  await to(y - 150);
  const before = await look();
  await page.mouse.move(x + 60, 200);
  await page.waitForTimeout(900);
  assert.notDeepEqual(await look(), before, "the tile did not open");
  await to(y + height - 100);
  await page.mouse.move(1149, 2);
  await page.waitForTimeout(900);
  await to(y - 150);
  const after = await look(), most = before.reduce((found, value, at) => Math.max(found, Math.abs(value - after[at])), 0);
  assert.ok(most <= 3, `the tile looks different after it has closed: ${most} of 255`);
});

test("the drawn lamp rises over a key, a question and a tile, and sinks again on the paper", async (t) => {
  const page = await open(t);
  const heightOver = async (address, thing) => {
    await page.goto(new URL(address, home).href);
    await page.waitForSelector("[data-lamp]");
    await page.evaluate(() => { document.documentElement.style.setProperty("--thejase-lamp-model", "drawn"); dispatchEvent(new Event("look")); });
    await page.locator(thing).first().hover();
    await page.waitForTimeout(1200);
    const over = await page.evaluate(() => Number(getComputedStyle(document.querySelector(".relief-shade")).getPropertyValue("--thejase-light-now")));
    await page.mouse.move(3, 300);
    await page.waitForTimeout(1500);
    return [over, await page.evaluate(() => Number(getComputedStyle(document.querySelector(".relief-shade")).getPropertyValue("--thejase-light-now")))];
  };
  for (const [address, thing] of [["/labs/keyboard/", ".keyboard-keys button:not(.is-away)"], ["/labs/answer-questions/", ".answer-question"], ["/", ".tile > a"]])
    assert.deepEqual(await heightOver(address, thing), [210, 130], address);
});

test("the drawing reaches the top edge of a page of any length", async (t) => {
  const page = await open(t);
  await page.goto(new URL("/labs/foil/", home).href);
  await page.waitForSelector("[data-lamp]");
  const empty = await page.evaluate(async () => {
    const drawing = document.querySelector("body > .relief-shade"), code = document.querySelector("pre"), faults = [];
    const row = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d");
    code.style.cssText = "box-sizing:border-box;overflow:hidden";
    for (let tall = 6000; tall < 6400; tall += 13) {
      code.style.blockSize = `${tall}px`;
      await new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))); });
      row.clearRect(0, 0, 1, 1);
      row.drawImage(drawing, 5, 0, 1, 1, 0, 0, 1, 1);
      if (!row.getImageData(0, 0, 1, 1).data[3]) faults.push(drawing.style.blockSize);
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
