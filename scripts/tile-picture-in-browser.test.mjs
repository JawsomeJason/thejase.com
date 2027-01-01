import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import sharp from "sharp";
import { brands, home, PAGES } from "./in-browser.mjs";
import { openStillTiles, setTiles } from "./tile-pieces.mjs";

/* What an open tile promises, for all 15 tiles at every width. A tile brings its picture and nothing else. */
const part = (value) => ((value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const luminance = (r, g, b) => 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b);
const WINDOWS = [...Array.from({ length: 81 }, (_, at) => [320 + at * 20, [720, 850, 1000][at % 3]]), [1151, 1063]];
const PROMISES = {
  "shows its picture, over at least a third of the tile": ({ outer, inner, cut }) => (inner.width * inner.height) / (outer.width * outer.height - cut) >= 1 / 3,
  "keeps the logo off the picture": ({ logo, inner, hasLogo, meet }) => !(hasLogo && meet(logo, inner)),
  "keeps the logo whole": ({ logo, outer, hasLogo }) => !hasLogo || (logo.left >= outer.left && logo.right <= outer.right && logo.top >= outer.top && logo.bottom <= outer.bottom),
  "has exactly one logo, of foil beside the picture or in the picture": ({ hasLogo, ownLogos }) => hasLogo + ownLogos === 1,
  "says nothing but the name of the company": ({ words, name }) => words === name,
  "keeps its picture the same space from every edge": ({ spaces }) => Math.max(...spaces) - Math.min(...spaces) <= 1,
  "has corners round the same middle": ({ outer, inner, spaces }) => inner.corner >= 4 && Math.abs(outer.corner - Math.min(...spaces) - inner.corner) <= 1,
  "keeps every button and field of the picture inside it": ({ casts, inner }) => casts.every((part) => part.left >= inner.left && part.right <= inner.right && part.top >= inner.top && part.bottom <= inner.bottom),
};

/* The threads of the paper are neither a line nor a shade. */
const SMOOTH = ":root { --thejase-paper-grain: none !important }";

test("every open tile keeps its promises, from 320 to 1920 px", async () => {
  const browser = await playwright.chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1512, height: 900 } });
  await page.goto(home);
  await openStillTiles(page);
  const faults = [];
  for (const [width, height] of WINDOWS) {
    await page.setViewportSize({ width, height });
    await setTiles(page, {});
    const tiles = await page.evaluate(() => {
      const boxOf = (node) => {
        const { left, top, right, bottom, width, height } = node.getBoundingClientRect();
        return { left, top, right, bottom, width, height, corner: parseFloat(getComputedStyle(node).borderTopLeftRadius) };
      };
      return [...document.querySelectorAll(".tile[data-brand]")].map((tile) => {
        const [outer, inner, logo] = [tile, tile.querySelector(".screen"), tile.querySelector(".company-logo")].map(boxOf);
        const isInside = (box) => box.width > 4 && box.height > 4 && box.left >= inner.left - 1 && box.right <= inner.right + 1 && box.top >= inner.top - 1 && box.bottom <= inner.bottom + 1;
        const ownLogos = [...tile.querySelector(".screen > *").shadowRoot.querySelectorAll(".logo, .mark")].filter((logo) => logo.checkVisibility() && isInside(boxOf(logo))).length;
        const fade = getComputedStyle(tile.querySelector(".shine"));
        const [wide, high] = ["wide", "high"].map((side) => parseFloat(fade.getPropertyValue(`--thejase-tile-cut-${side}`)) || 0);
        const casts = [...tile.querySelector(".screen > *").shadowRoot.querySelectorAll("[part~=plate]")].filter((part) => part.checkVisibility()).map(boxOf).filter(({ width }) => width > 0);
        const spaces = [inner.left - outer.left, outer.right - inner.right, inner.top - outer.top, outer.bottom - inner.bottom].filter((space) => space < 20);
        return { brand: tile.dataset.brand, outer, inner, logo, ownLogos, casts, spaces, cut: wide * high, words: tile.querySelector("a").innerText.trim(), name: tile.querySelector(".visually-hidden").textContent, hasLogo: logo.right > outer.left && logo.left < outer.right && logo.bottom > outer.top && logo.top < outer.bottom };
      });
    });
    assert.equal(tiles.length, 15);
    const meet = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
    for (const tile of tiles)
      for (const [promise, holds] of Object.entries(PROMISES))
        if (!holds({ ...tile, meet })) faults.push(`${promise}: not ${tile.brand} at ${width} x ${height}`);
  }
  await browser.close();
  assert.deepEqual(faults, []);
});

const TILES = ["kickstarter", "brightwheel", "pagerduty", "food-network", "diy-network"];
for (const engine of ["chromium", "webkit", "firefox"])
  test(`the shade of a picture stands where the picture stands in every frame, in and out, in ${engine}`, async () => {
    const browser = await playwright[engine].launch();
    const page = await browser.newPage({ viewport: { width: 1512, height: 982 } });
    await page.goto(home);
    const faults = [];
    for (const brand of TILES) {
      const tile = page.locator(`.tile[data-brand=${brand}]`);
      await tile.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
      const box = await tile.boundingBox();
      await tile.evaluate((node) => {
        const [screen, page] = [node.querySelector(".screen"), node.querySelector(".screen > *")];
        window.frames = [];
        window.reads = true;
        (function read() {
          const [frame, body] = [screen.getBoundingClientRect(), page.getBoundingClientRect()];
          const style = getComputedStyle(screen);
          if (style.visibility === "visible") window.frames.push({ far: Math.hypot(frame.left - body.left, frame.top - body.top), at: frame.left + frame.top, casts: style.boxShadow !== "none" });
          if (window.reads) requestAnimationFrame(read);
        })();
      });
      await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.4);
      await page.waitForTimeout(1300);
      await page.mouse.move(2, 2);
      await page.waitForTimeout(1100);
      const frames = await page.evaluate(() => { window.reads = false; return window.frames; });
      const ways = new Set(frames.map(({ at }) => Math.round(at)));
      if (frames.length < 10 || ways.size < 5) faults.push(`${brand}: only ${ways.size} places in ${frames.length} frames`);
      if (!frames.some(({ casts }) => casts)) faults.push(`${brand}: no shade`);
      const worst = Math.max(...frames.map(({ far }) => far));
      if (worst > 3) faults.push(`${brand}: the shade stands ${worst.toFixed(0)} px away from the picture`);
    }
    await browser.close();
    assert.deepEqual(faults, []);
  });

test("where the foil logo stays in the tile, the picture never shows a second one, in any frame of opening and closing", async () => {
  const browser = await playwright.chromium.launch();
  const seconds = [];
  for (const width of [1512, 740]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(home);
    for (const brand of ["travel-channel", "pagerduty", "food-network"]) {
      const tile = page.locator(`.tile[data-brand="${brand}"]`);
      await page.mouse.move(1, 1);
      await tile.scrollIntoViewIfNeeded();
      await tile.evaluate((node) => {
        const logos = [...node.querySelector(".screen > *").shadowRoot.querySelectorAll(".logo, .mark")];
        window.seen = [];
        window.isOver = false;
        const look = () => { window.seen.push(logos.some((logo) => logo.checkVisibility({ visibilityProperty: true }))); if (!window.isOver) requestAnimationFrame(look); };
        look();
      });
      await tile.hover();
      await page.waitForTimeout(900);
      const stays = await tile.evaluate((node) => { const [a, b] = [node, node.querySelector(".company-logo")].map((one) => one.getBoundingClientRect()); return b.right > a.left && b.left < a.right && b.bottom > a.top && b.top < a.bottom; });
      await page.mouse.move(1, 1);
      await page.waitForTimeout(900);
      const frames = await page.evaluate(() => { window.isOver = true; return window.seen; });
      assert.ok(stays && frames.length > 20, `${brand} at ${width} px: the logo stays ${stays}, ${frames.length} frames`);
      if (frames.includes(true)) seconds.push(`${brand} at ${width} px, in ${frames.filter(Boolean).length} of ${frames.length} frames`);
    }
    await page.close();
  }
  await browser.close();
  assert.deepEqual(seconds, []);
});

test("the footer is black with white on every page", async () => {
  const browser = await playwright.chromium.launch();
  const page = await browser.newPage();
  const faults = [];
  for (const width of [412, 1512]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [...PAGES, "/resume/", "/labs/", "/design-system/"]) {
      await page.goto(new URL(path, home).href, { waitUntil: "domcontentloaded" });
      const found = await page.evaluate(() => {
        const foot = document.querySelector(".foot");
        if (!foot) return "no footer";
        const [ground, name] = [getComputedStyle(foot), getComputedStyle(foot.querySelector("p"))];
        const { left, right } = foot.getBoundingClientRect();
        return [ground.backgroundColor, name.color, left <= 0 && right >= document.documentElement.clientWidth].join(" | ");
      });
      if (found !== "rgb(22, 22, 22) | rgb(255, 255, 255) | true") faults.push(`${path} at ${width}: ${found}`);
    }
  }
  await browser.close();
  assert.deepEqual(faults, []);
});

test("the paper is the one of the tokens and white on a company page, the gaps are 16 px and 10 on a phone, and a pressed field has no line", async () => {
  const browser = await playwright.chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  const faults = [];
  for (const [width, gap] of [[412, 10], [1512, 16]]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [...PAGES, "/resume/", "/design-system/"]) {
      await page.goto(new URL(path, home).href, { waitUntil: "domcontentloaded" });
      const paper = await page.evaluate(() => [document.documentElement, document.body].map((node) => getComputedStyle(node).backgroundColor).find((color) => color !== "rgba(0, 0, 0, 0)"));
      if (paper !== (PAGES.slice(1, -1).includes(path) ? "rgb(255, 255, 255)" : "rgb(247, 227, 202)")) faults.push(`${path} at ${width}: paper of ${paper}`);
    }
    await page.goto(home);
    const between = await page.evaluate(() => {
      const [one, other] = ["humu", "unicycle"].map((brand) => document.querySelector(`.tile[data-brand=${brand}]`).getBoundingClientRect());
      return other.left - one.right;
    });
    if (Math.abs(between - gap) > 0.5) faults.push(`a gap of ${between} px at ${width}`);
    await page.goto(new URL("/contact/", home).href);
    await page.addStyleTag({ content: SMOOTH });
    const field = page.locator("input[name=name]");
    /* A line is lighter on both sides of it. A slope is lighter on one side at once, and on the other little by little. */
    const look = async () => {
      const box = await field.boundingBox();
      const { data, info } = await sharp(await page.screenshot({ clip: { x: box.x + box.width / 2, y: box.y - 6, width: 1, height: 24 } })).greyscale().raw().toBuffer({ resolveWithObject: true });
      const down = Array.from({ length: info.height }, (_, at) => data[at * info.width]);
      return { down, line: Math.max(...down.slice(3, -3).map((value, at) => Math.min(down[at], down[at + 6]) - value)) };
    };
    const { down, line } = await look();
    if (line > 15) faults.push(`a line in the field at ${width}: ${line} of 255 darker than both its sides`);
    await field.evaluate((node) => { node.style.border = "1px solid #8f929e"; });
    const drawn = await look();
    if (drawn.line <= 15) faults.push(`the check does not see a pale line of 1 px: ${drawn.line} of 255`);
    if (Math.min(...down) > 250) faults.push(`no slope in the field at ${width}`);
    console.log(`darkest shade of a field at ${width}px: ${Math.min(...down)} of 255`);
  }
  await browser.close();
  assert.deepEqual(faults, []);
});

test("a strip at the side of a company page has the corner and the shine of its tile, the same logo when touched, no print on a page without cloth, and covers nothing at rest", async () => {
  const browser = await playwright.chromium.launch();
  const [wall, page] = await Promise.all([0, 1].map(() => browser.newPage({ viewport: { width: 1512, height: 900 } })));
  await wall.goto(home);
  const lookOf = (host) => {
    const [paint, logo] = [getComputedStyle(host.querySelector(".shine")), getComputedStyle(host.querySelector(".company-logo"))];
    const fade = getComputedStyle(host).getPropertyValue("--thejase-finish-strength");
    const placed = [".shine", ".company-logo"].map((part) => getComputedStyle(host.querySelector(part)).transform).filter((turn) => !/^(none|matrix\(1, 0, 0, 1, 0, 0\)|matrix3d\(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -[\d.]+, 0, 0, 0, 1\))$/.test(turn));
    return { placed, corner: getComputedStyle(host).borderTopLeftRadius, shine: [paint.opacity, fade], logo: logo.color };
  };
  const faults = [];
  for (const [at, company] of brands.entries()) {
    const next = brands[at + 1];
    if (!next) continue;
    await page.goto(new URL(`/${company}/`, home).href);
    await page.evaluate(() => { document.documentElement.dataset.fromWall = ""; });
    const [strip, tile] = [page.locator(".ways > [rel=next] > .strip"), wall.locator(`.tile[data-brand=${next}]`)];
    for (const state of ["at rest", "touched"]) {
      if (state === "touched") {
        await Promise.all([page.hover(".ways > [rel=next]"), tile.hover()]);
        await Promise.all([page, wall].map((one) => one.waitForTimeout(700)));
      }
      const [a, b] = await Promise.all([strip.evaluate(lookOf), tile.evaluate(lookOf)]);
      if (state === "at rest") {
        if (a.logo === b.logo) faults.push(`${next} at rest: the strip on a white page has the ink of the cloth, ${a.logo}`);
        delete a.logo; delete b.logo;
      }
      if (JSON.stringify(a) !== JSON.stringify(b)) faults.push(`${next} ${state}: the strip has ${JSON.stringify(a)}, and the tile has ${JSON.stringify(b)}`);
    }
    await Promise.all([page, wall].map((one) => one.mouse.move(700, 2)));
    await wall.waitForTimeout(500);
  }
  for (const width of [360, 412, 820, 900, 1024, 1151, 1280, 1512, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(new URL("/brightwheel/", home).href);
    await page.evaluate(() => { document.documentElement.dataset.fromWall = ""; });
    await page.waitForTimeout(200);
    const covered = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll(".sheet > .part, .foot")].map((node) => node.getBoundingClientRect());
      return [...document.querySelectorAll(".ways .strip")].flatMap((strip) => {
        const own = strip.getBoundingClientRect();
        return boxes.filter((box) => Math.min(own.right, box.right) - Math.max(own.left, box.left) > 0.5 && Math.min(own.bottom, box.bottom) - Math.max(own.top, box.top) > 0.5).map(() => strip.parentElement.rel);
      });
    });
    if (covered.length) faults.push(`at ${width} px the strip ${covered.join(" and ")} lies over the page`);
  }
  await browser.close();
  assert.deepEqual(faults, []);
});

test("a tile rises and a field is sunken: the darkest shade lies outside the one and inside the other", async () => {
  const browser = await playwright.chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 });
  const darkest = async (thing, side) => {
    await thing.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
    const { x, y, width, height } = await thing.boundingBox();
    const edge = side === "below" ? y + height : y;
    const { data, info } = await sharp(await page.screenshot({ clip: { x: x + width * (side === "below" ? 0.36 : 0.62), y: edge - 14, width: 1, height: 28 } })).greyscale().raw().toBuffer({ resolveWithObject: true });
    const down = Array.from({ length: info.height }, (_, at) => data[at * info.width]);
    const least = Math.min(...down);
    return { far: (down.indexOf(least) / 2 - 14) * (side === "below" ? 1 : -1), least };
  };
  await page.goto(home);
  await page.addStyleTag({ content: SMOOTH });
  const faults = [];
  const tiles = [...brands.map((brand) => [brand, `.tile[data-brand=${brand}]`]), ["the blank tile", ".yours"]];
  for (const [name, tile] of tiles) {
    const { far, least } = await darkest(page.locator(tile), "below");
    if (far < -0.6 || least > 246) faults.push(`${name}: ${least} of 255 at ${far} px outside`);
  }
  await page.locator(".yours").hover();
  await page.waitForTimeout(500);
  const open = [["the blank tile with its form", ".yours", "below", 1], ["its field", ".yours textarea", "above", -1]];
  for (const [name, thing, side, way] of open) {
    const { far, least } = await darkest(page.locator(thing), side);
    if (far * way < -0.6 || least > 246) faults.push(`${name}: ${least} of 255 at ${far} px outside`);
  }
  await page.goto(new URL("/contact/", home).href);
  await page.addStyleTag({ content: SMOOTH });
  for (const name of ["name", "email"]) {
    const { far, least } = await darkest(page.locator(`input[name=${name}]`), "above");
    if (far > 0.6 || least > 246) faults.push(`the field for the ${name}: ${least} of 255 at ${far} px outside`);
  }
  await browser.close();
  assert.deepEqual(faults, []);
});

test("a raised thing on a full color takes its light from that color, on every company page", async () => {
  const browser = await playwright.chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1512, height: 900 } });
  const faults = [];
  let looked = 0;
  for (const company of brands) {
    await page.goto(new URL(`/${company}/`, home).href);
    await page.waitForTimeout(150);
    for (const thing of await page.locator('.sheet .button:is([data-variant="primary"], [data-variant="secondary"])').all()) {
      if (!(await thing.isVisible())) continue;
      looked++;
      await thing.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
      const box = await thing.evaluate((node) => {
        const { x, y, width, height } = node.getBoundingClientRect(), plate = getComputedStyle(node, "::before");
        const [wide, high] = [plate.width, plate.height].map(parseFloat);
        return { x: x + (width - wide) / 2, y: y + (height - high) / 2, width: wide };
      });
      const [ROUND, AWAY] = [6, 1];
      const { data, info } = await sharp(await page.screenshot({ clip: { x: box.x + box.width * 0.3, y: box.y - ROUND, width: box.width * 0.4, height: ROUND - AWAY } })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const light = Array.from({ length: info.width * info.height }, (_, at) => luminance(data[at * 3], data[at * 3 + 1], data[at * 3 + 2]));
      const ground = await page.evaluate(() => getComputedStyle(document.querySelector(".sheet > .part")).getPropertyValue("--thejase-color-brand").match(/\w\w/g).map((part) => Number.parseInt(part, 16)));
      const most = (Math.max(...light) + 0.05) / (luminance(...ground) + 0.05);
      if (most > 1.35) faults.push(`${company}: the ground beside a button is ${most.toFixed(2)} times as light as its color`);
    }
  }
  await browser.close();
  assert.ok(looked, "no raised button to look at");
  assert.deepEqual(faults, []);
});

test("a touched tile keeps the place and the size of its shade, and only the color of the shade changes a little", async () => {
  const browser = await playwright.chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 } });
  await page.goto(home);
  const faults = [];
  for (const brand of ["kickstarter", "pagerduty", "food-network", "unicycle", "hgtv", "great-american-country"]) {
    const tile = page.locator(`.tile[data-brand=${brand}]`);
    await page.mouse.move(2, 2);
    await tile.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.waitForTimeout(400);
    const lengths = () => tile.evaluate((node) => [getComputedStyle(node, "::before").boxShadow, ...[...node.querySelectorAll(".tile-foot > i")].map((step) => getComputedStyle(step).filter)].join(" ").match(/-?[\d.]+px/g).join(" "));
    const { x, y, width, height } = await tile.boundingBox();
    const paper = async () => sharp(await page.screenshot({ clip: { x: x + width * (brand === "kickstarter" ? 0.5 : 0.1), y: y + height + 1, width: width * 0.2, height: 14 } })).greyscale().raw().toBuffer();
    const [rest, before] = [await lengths(), await paper()];
    await page.mouse.move(x + width * 0.4, y + height * 0.4);
    for (const at of [80, 160, 900]) {
      await page.waitForTimeout(at);
      if ((await lengths()) !== rest) faults.push(`${brand}: the shade moves or changes its size`);
      const now = await paper();
      const most = Math.max(...[...now].map((value, i) => Math.abs(value - before[i])));
      if (most > 20) faults.push(`${brand}: the paper gets ${most} of 255 darker or lighter`);
    }
    if (rest.split(" ").length < 6) faults.push(`${brand}: a shade of only ${rest}`);
  }
  await browser.close();
  assert.deepEqual([...new Set(faults)], []);
});
