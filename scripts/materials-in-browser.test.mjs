import assert from "node:assert/strict";
import { test } from "node:test";
import playwright from "playwright";
import sharp from "sharp";
import { home } from "./in-browser.mjs";

const AWAY = { x: 24, y: 12 };
const ROOM = 30;
const luminance = (r, g, b) => [r, g, b].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
/** Four dots become one, because a browser may lay a part that scrolls half a dot aside. */
const rawOf = async (picture) => {
  const { width } = await sharp(picture).metadata();
  return sharp(picture).resize(Math.round(width / 4)).removeAlpha().raw().toBuffer();
};

async function open(browser, reducedMotion) {
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, reducedMotion });
  await page.goto(home);
  await page.waitForTimeout(1200);
  return page;
}

test("a thing on the table and its wall move as one body", async () => {
  const browser = await playwright.chromium.launch();
  const page = await open(browser, "reduce");
  const apart = [];
  for (const thing of await page.locator("[data-thing] > .sticker").all()) {
    await thing.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const name = await thing.evaluate((node) => node.parentElement.dataset.thing);
    await page.addStyleTag({ content: "[data-thing] > .name, .table > h2 { visibility: hidden }" });
    await page.mouse.move(2, 2);
    await page.waitForTimeout(250);
    const box = await thing.boundingBox();
    const seen = async (by) => rawOf(await page.screenshot({ clip: { x: Math.round(box.x) - ROOM + by.x, y: Math.round(box.y) - ROOM + by.y, width: Math.round(box.width) + 2 * ROOM - AWAY.x, height: Math.round(box.height) + 2 * ROOM - AWAY.y } }));
    const before = await seen({ x: 0, y: 0 });
    /* A thing turns with its name, so the parent of both moves, and it moves along the page and not along the turned thing. */
    await thing.evaluate(({ parentElement }, { x, y }) => { parentElement.style.translate = `${x}px ${y}px`; }, AWAY);
    await page.waitForTimeout(150);
    const after = await seen(AWAY);
    await thing.evaluate(({ parentElement }) => { parentElement.style.translate = ""; });
    const other = before.reduce((count, value, i) => count + (Math.abs(value - after[i]) > 12), 0) / before.length;
    if (other > 0.01) apart.push(`${name}: ${(100 * other).toFixed(1)} percent of its picture stays behind`);
  }
  await browser.close();
  assert.deepEqual(apart, []);
});

test("nothing that is formed changes its place under the pointer or under a press", async () => {
  const browser = await playwright.chromium.launch();
  const page = await open(browser, "no-preference");
  const moved = [];
  for (const thing of await page.locator(":is([data-thing] > .sticker, .wall .tile[data-brand])").all()) {
    await thing.scrollIntoViewIfNeeded();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(260);
    const at = () => thing.evaluate((node) => { const part = node.querySelector(":scope > :is(button, a, div)") ?? node; const { x, y, width } = part.getBoundingClientRect(); return [x, y, width]; });
    const rest = await at();
    const { x, y, width, height } = await thing.boundingBox();
    await page.mouse.move(x + width * 0.3, y + height * 0.3);
    await page.waitForTimeout(260);
    const over = await at();
    if (over.some((value, i) => Math.abs(value - rest[i]) > 1)) moved.push(await thing.evaluate((node) => node.dataset.brand ?? node.parentElement.dataset.thing));
  }
  await browser.close();
  assert.deepEqual(moved, []);
});

test("the foil shows the same bands in every browser", async () => {
  const rowOf = async (engine) => {
    const browser = await playwright[engine].launch();
    const page = await browser.newPage({ viewport: { width: 1512, height: 900 }, reducedMotion: "reduce" });
    await page.goto(new URL("/labs/", home).href);
    const foil = page.locator(".foil-card");
    await foil.scrollIntoViewIfNeeded();
    await foil.evaluate((node) => { node.style.setProperty("--thejase-light-x", 0.2); node.style.setProperty("--thejase-light-y", 0.1); });
    await page.addStyleTag({ content: ".foil-card > * { visibility: hidden }" });   // the bands alone, without the words on them
    await page.waitForTimeout(500);
    const { data, info } = await sharp(await foil.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    await browser.close();
    const line = Math.round(info.height * 0.85) * info.width;
    return Array.from({ length: 24 }, (_, i) => [0, 1, 2].map((part) => data[(line + Math.round(info.width * (0.06 + i * 0.038))) * 3 + part]));
  };
  const [one, ...others] = await Promise.all(["chromium", "webkit", "firefox"].map(rowOf));
  for (const other of others) {
    const far = one.map((point, i) => Math.max(...point.map((part, at) => Math.abs(part - other[i][at]))));
    assert.ok(Math.max(...far) < 40, `the colors are up to ${Math.max(...far)} of 255 apart`);
  }
});

test("the foil word stays black: wherever the pointer is, half of its ink keeps 3 to 1 against the paper, and it stays text", async () => {
  const browser = await playwright.chromium.launch({ args: ["--use-angle=metal"] });
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 });
  await page.goto(home);
  const word = page.locator("h1 .hologram:has(canvas)");
  await word.waitFor();
  const paper = luminance(...(await page.evaluate(() => getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number))));
  const pixels = async () => {
    const { data, info } = await sharp(await word.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    return Float32Array.from({ length: info.width * info.height }, (_, i) => luminance(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]));
  };
  const plain = await page.addStyleTag({ content: ".hologram > canvas { visibility: hidden }" });
  const ink = (await pixels()).map((light) => Number(light < 0.02));
  await plain.evaluate((node) => node.remove());
  const all = ink.reduce((sum, is) => sum + is, 0);
  let least = 1;
  for (let x = 0; x <= 4; x++)
    for (let y = 0; y <= 2; y++) {
      await page.mouse.move(6 + x * 375, 6 + y * 480);
      await page.waitForTimeout(250);
      least = Math.min(least, (await pixels()).filter((light, i) => ink[i] && (paper + 0.05) / (light + 0.05) >= 3).length / all);
    }
  assert.ok(least >= 0.5, `only ${Math.round(least * 100)} % of the ink keeps 3 to 1`);
  assert.equal((await word.textContent()).trim(), "want");
  await browser.close();
});

test("no page can be moved sideways, though a foot may lie past the edge of the window", async () => {
  const browser = await playwright.chromium.launch();
  const wide = [];
  for (const width of [320, 412, 756])
    for (const at of ["/", "/contact/", "/kickstarter/", "/labs/", "/design-system/materials/"]) {
      const page = await browser.newPage({ viewport: { width, height: 700 } });
      await page.goto(new URL(at, home).href);
      await page.waitForTimeout(500);
      if (await page.evaluate(() => { scrollTo(80, 0); return scrollX; })) wide.push(`${at} at ${width}`);
      await page.close();
    }
  await browser.close();
  assert.deepEqual(wide, []);
});

test("a button with the focus shows a ring that stands out from the page and from its line at rest", async () => {
  const browser = await playwright.chromium.launch();
  const faint = [];
  for (const [way, options] of Object.entries({ usual: {}, "more contrast": { contrast: "more" }, "forced colors": { forcedColors: "active" } })) {
    const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, ...options });
    await page.goto(new URL("/contact/", home).href);
    await page.keyboard.press("Tab");
    const buttons = await page.locator('.button:is([data-variant="primary"], [data-variant="secondary"]):visible').all();
    assert.ok(buttons.length, "no raised button to look at");
    for (const button of buttons) {
      const line = () => button.evaluate((node) => { const s = getComputedStyle(node, "::before"); return { width: s.outlineStyle === "none" ? 0 : parseFloat(s.outlineWidth), color: s.outlineColor, page: getComputedStyle(document.body).backgroundColor }; });
      const rest = await line();
      await button.focus();
      const ring = await line();
      const [light, dark] = [ring.color, ring.page].map((color) => luminance(...color.match(/[\d.]+/g).map(Number)) + 0.05).sort((a, b) => b - a);
      if (light / dark < 3 || ring.width < 2 || ring.width <= rest.width) faint.push(`${(await button.textContent()).trim()}, ${way}: ${ring.width} px, ${(light / dark).toFixed(1)} to 1`);
      await button.blur();
    }
    await page.close();
  }
  await browser.close();
  assert.deepEqual(faint, []);
});

test("each slider of the Materials page changes the tile, says its line of CSS, and goes back", async () => {
  const browser = await playwright.chromium.launch({ args: ["--use-angle=metal"] });   // the lamp needs a graphics card
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, reducedMotion: "no-preference" });
  await page.goto(new URL("/design-system/materials/", home).href);
  await page.waitForSelector("[data-lamp]");
  /* The picture in the tile moves by itself, and a change of its own would hide a slider that does nothing. */
  const film = await page.addStyleTag({ content: ".trial .screen { visibility: hidden !important }" });
  const tile = page.locator(".trial .tile");
  await tile.scrollIntoViewIfNeeded();
  let box;
  const look = async () => sharp(await page.screenshot({ clip: { x: box.x - 14, y: box.y - 14, width: box.width + 28, height: box.height + 28 } })).removeAlpha().raw().toBuffer();
  const faults = [];
  /* The lamp comes from far away to the first focus, and its way would count as a change of the first slider. */
  await page.mouse.move(2, 2);
  await page.locator(".trial [data-option] input").first().focus();
  await page.waitForTimeout(1500);
  for (const row of await page.locator(".trial [data-option]").all()) {
    const option = await row.getAttribute("data-option"), slider = row.locator("input");
    await film.evaluate((sheet, isOn) => { sheet.disabled = isOn; }, option === "--thejase-parallax-reach");
    const seen = [];
    for (const key of ["Home", "End"]) {
      await slider.focus();
      await page.keyboard.press(key === "Home" ? "End" : "Home");
      await page.keyboard.press(key);
      box = await tile.boundingBox();   // the page scrolls to the slider, and the tile stays beside it
      const [across, down] = option === "--thejase-light-height" ? [-0.1, 0.5] : [0.9, 0.15];   // the height of the lamp shows beside a tile, and its rise over one
      if (option !== "--thejase-elevation-high") await page.mouse.move(box.x + box.width * across, box.y + box.height * down);
      await page.waitForTimeout(option === "--thejase-pull-speed" ? 0 : 900);
      const line = await page.locator(".trial .line code").textContent();
      if (line !== `${option}: ${await slider.inputValue()};`) faults.push(`${option}: the line says ${line}`);
      seen.push(option === "--thejase-pull-speed" ? Buffer.from([await tile.evaluate((node) => Number(getComputedStyle(node).getPropertyValue("--thejase-pull-speed")))]) : await look());
      await page.mouse.move(2, 2);
    }
    const most = seen[0].reduce((found, value, i) => Math.max(found, Math.abs(value - seen[1][i])), 0);
    if (most < (option === "--thejase-pull-speed" ? 1 : 8)) faults.push(`${option}: nothing changes between its ends`);
    await page.locator(".trial .resets").click();
    await page.waitForTimeout(100);
    if (await tile.evaluate((node, name) => node.style.getPropertyValue(name), option)) faults.push(`${option}: it does not go back`);
  }
  await browser.close();
  assert.deepEqual(faults, []);
});

test("without the lamp the Materials page shows no slider for it", async () => {
  const browser = await playwright.chromium.launch({ args: ["--use-angle=metal"] });
  const page = await browser.newPage({ viewport: { width: 412, height: 915 }, reducedMotion: "reduce" });
  await page.goto(new URL("/design-system/materials/", home).href);
  await page.waitForTimeout(800);
  const shown = await page.locator(".trial [data-option]").evaluateAll((rows) => rows.filter((row) => row.checkVisibility()).map((row) => row.dataset.option));
  await browser.close();
  assert.ok(shown.length > 5);
  assert.deepEqual(shown.filter((option) => option.startsWith("--thejase-light-")), []);
});

test("the amount on the gift card and the number of the hologram can be read at each place of the light", async () => {
  const browser = await playwright.chromium.launch({ args: ["--use-angle=metal"] });
  const page = await open(browser, "no-preference");
  const least = {};
  const measure = async (name, part) => {
    const box = await part.boundingBox();
    for (const [x, y] of [[0.1, 0.1], [0.9, 0.2], [0.5, 0.6], [0.15, 0.9], [0.9, 0.9]]) {
      await page.mouse.move(box.x + box.width * x, box.y + box.height * y);
      await page.waitForTimeout(350);
      const shot = async (css) => { const sheet = await page.addStyleTag({ content: css || "x {}" }); await page.waitForTimeout(60); const raw = await sharp(await page.screenshot({ clip: box })).removeAlpha().raw().toBuffer(); await sheet.evaluate((node) => node.remove()); return raw; };
      const [words, ground] = [await shot(""), await shot(`[data-thing="${name}"] :is(.foiled:not(i), .hologram) { visibility: hidden !important }`)];
      const ratios = [];
      for (let i = 0; i < words.length; i += 3) {
        if (Math.max(...[0, 1, 2].map((c) => Math.abs(words[i + c] - ground[i + c]))) < 24) continue;
        const [light, dark] = [words, ground].map((raw) => luminance(raw[i], raw[i + 1], raw[i + 2]) + 0.05).sort((a, b) => b - a);
        ratios.push(light / dark);
      }
      const reached = ratios.filter((ratio) => ratio >= 3).length / ratios.length;
      least[name] = Math.min(least[name] ?? 1, reached);
    }
  };
  const card = page.locator('[data-thing="foil"]'), number = page.locator('[data-thing="hologram"] .hologram');
  await card.scrollIntoViewIfNeeded();
  for (const color of await card.locator("input[type=radio]").all()) {
    await color.check();
    await measure("foil", card.locator("strong"));
  }
  await number.scrollIntoViewIfNeeded();
  await measure("hologram", number);
  await browser.close();
  console.log(`share of the ink with 3 to 1 or more: ${JSON.stringify(least)}`);
  assert.ok(least.foil >= 0.9 && least.hologram >= 0.5, JSON.stringify(least));
});

test("a thing that is not lit takes a new elevation and a new surface at once, in every browser", async (t) => {
  /* Each aspect alone, because one that is painted again takes the others on the same ::before with it. */
  const ASPECTS = { boxShadow: "--thejase-relief: embossed", backgroundImage: "--thejase-relief: flat; --thejase-finish: foiled" };
  for (const engine of ["chromium", "webkit", "firefox"]) {
    const browser = await playwright[engine].launch();
    t.after(() => browser.close());
    for (const [paints, flags] of Object.entries(ASPECTS)) {
      const page = await browser.newPage({ reducedMotion: "reduce" });
      await page.goto(new URL("/contact/", home).href);
      await page.addStyleTag({ content: `@layer page { .button[type=submit] { ${flags}; --thejase-lit: unlit; &.is-changed { --thejase-elevation: 9; --thejase-surface: rgb(200, 0, 0) } } }` });
      const button = page.locator(".button[type=submit]");
      const look = () => button.evaluate((node, paints) => getComputedStyle(node, "::before")[paints], paints);
      const before = await look();
      await button.evaluate((node) => node.classList.add("is-changed"));
      await page.waitForTimeout(100);
      const after = await look();
      await page.close();
      assert.ok(before !== "none" && after !== before, `${engine}: ${paints} keeps the old look`);
    }
  }
});
