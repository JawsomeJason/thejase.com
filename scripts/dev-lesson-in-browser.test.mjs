import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import playwright from "playwright";
import sharp from "sharp";
import { devServer } from "./dev-server.mjs";
import { reasonToSkipSpeedRun } from "./speed-on-call.mjs";

const ENGINES = ["chromium", "webkit", "firefox"];
const ADDRESS = `${await devServer()}/labs/raised-button/`;
const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8");
const FILE = read("dev/raised-button/button.html");
const open = async (t, engine, options = {}) => {
  const browser = await playwright[engine].launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1151, height: 1063 }, ...options });
  await page.goto(ADDRESS);
  return page;
};
const shadeOf = (button) => button.evaluate((node) => {
  const outside = getComputedStyle(node, "::before").boxShadow.split(/,(?![^(]*\))/).filter((one) => !one.includes("inset")).at(-1);
  return outside.replace(/[\w-]+\([^)]*\)/, "").match(/-?[\d.e-]+(?=px)/g).slice(0, 2).map(Number);
});
const apart = (one, other) => Math.abs((((one - other) % 360) + 540) % 360 - 180);

test("each part that the lesson shows is the part that runs, and both are the file that people copy", async (t) => {
  const page = await open(t, "chromium");
  const seen = [];
  for (const [i, part] of ["paper", "light", "dome", "press", "words", "turn", "borders"].entries()) {
    const step = page.locator(`#${part}`), frame = step.locator("iframe");
    await frame.scrollIntoViewIfNeeded();
    const flat = (code) => code.replace(/^ +/gm, "").trim();
    const shown = flat(await step.locator("pre").innerText());
    const running = await frame.contentFrame().locator("[data-part]").evaluateAll((all) => all.map((one) => [one.dataset.part, one.textContent]));
    assert.equal(running.length, i + 1, `${part}: the frame runs ${running.length} parts`);
    assert.equal(running.at(-1)[0], part);
    assert.equal(flat(running.at(-1)[1]).replace("@media all", "@media (forced-colors: active)"), shown, `${part}: the frame runs other code than the page shows`);
    assert.ok(flat(FILE).includes(shown), `${part}: the shown code is not in the file`);
    seen.push(part);
  }
  assert.deepEqual([...FILE.matchAll(/^ {2}@layer (\w+) \{/gm)].map(([, name]) => name), seen, "a part of the file is missing in the lesson");
});

test("each switch takes its part out of the running button, and puts it back", async (t) => {
  const page = await open(t, "chromium");
  for (const part of ["light", "dome", "press", "words", "turn", "borders"]) {
    const step = page.locator(`#${part}`), button = step.locator("iframe").contentFrame().locator(".raised-button").first();
    await step.locator("iframe").scrollIntoViewIfNeeded();
    const look = async () => {
      if (part === "words") await button.evaluate((node) => { node.ariaPressed = "true"; });
      await page.waitForTimeout(300);
      return JSON.stringify(await button.evaluate((node) => [getComputedStyle(node, "::before").boxShadow, getComputedStyle(node, "::before").backgroundColor, getComputedStyle(node).borderTopWidth]));
    };
    const before = await look();
    await step.locator('[data-box="part"]').uncheck();
    const without = await look();
    await step.locator('[data-box="part"]').check();
    assert.notEqual(without, before, `${part}: nothing changes without it`);
    assert.equal(await look(), before, `${part}: it does not come back`);
  }
});

for (const engine of ENGINES)
  test(`${engine}: the light stays under the hand, and the shade falls away from it and grows with the slant`, async (t) => {
    const page = await open(t, engine);
    const scene = page.locator(".stage .light-scene"), light = scene.locator(".light-dot"), button = scene.locator(".raised-button");
    const { x, y, width, height } = await scene.boundingBox(), [middleX, middleY] = [x + width / 2, y + height / 2];
    const at = await light.boundingBox();
    /* A mouse stands on whole px, and two of the engines report no others. */
    const from = [Math.round(at.x + at.width / 2), Math.round(at.y + at.height / 2)], off = [at.x + at.width / 2 - from[0], at.y + at.height / 2 - from[1]];
    await page.mouse.move(...from);
    await page.mouse.down();
    const faults = [];
    for (const [right, down] of [[0, 0], [50, 0], [100, 0], [100, 100], [0, 100], [-70, 100], [-100, -20], [30, -100]]) {
      const hand = [Math.round(middleX + right), Math.round(middleY + down)];
      await page.mouse.move(...hand);
      const place = [hand[0] + off[0] - middleX, hand[1] + off[1] - middleY], shade = await shadeOf(button), box = await light.boundingBox();
      if (Math.hypot(box.x + box.width / 2 - middleX - place[0], box.y + box.height / 2 - middleY - place[1]) > 1) faults.push(`light at ${right}, ${down}: it is not under the hand`);
      const far = Math.hypot(...place, 0.01), slant = Math.min(0.89, far / Math.hypot(far, 45));
      if (place.some((one, i) => Math.abs(shade[i] + (6 * one * slant) / far) > 0.05)) faults.push(`light at ${right}, ${down}: the shade lies at ${shade}`);
    }
    await page.mouse.move(Math.floor(x + width) + 10, Math.round(middleY));
    const box = await light.boundingBox();
    if (box.x + box.width > x + width + 1) faults.push("the light leaves the scene");
    await page.mouse.up();
    assert.deepEqual(faults, []);
    const ranges = light.locator("input"), placeOf = () => scene.evaluate((node) => ["--light-x", "--light-y"].map((name) => Number(getComputedStyle(node).getPropertyValue(name)))), before = await placeOf();
    for (const i of [0, 1]) {
      await ranges.nth(i).focus();
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowDown");
    }
    const after = await placeOf();
    assert.ok(Math.abs(after[0] - before[0] + 20) < 0.01 && Math.abs(after[1] - before[1] - 20) < 0.01, `the arrow keys move the light from ${before} to ${after}`);
  });

const stepOf = async (page, part) => {
  const step = page.locator(`#${part}`), frame = step.locator("iframe").first(), inside = frame.contentFrame();
  await frame.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  return { step, inside, button: inside.locator(".raised-button"), numbers: async () => (await step.locator("[data-read]").allTextContents()).map(parseFloat), light: (x, y) => inside.locator(".light-scene").evaluate((node, [x, y]) => { node.style.setProperty("--light-x", x); node.style.setProperty("--light-y", y); }, [x, y]) };
};

test("each of three buttons throws its shade away from the light, and the page says the side that the shadow has", async (t) => {
  const page = await open(t, "chromium"), { step, button, numbers, light } = await stepOf(page, "light");
  await light(55, -10);
  await page.waitForTimeout(300);
  for (const [i, place] of [-110, 0, 110].entries()) {
    const [x, y] = await shadeOf(button.nth(i)), falls = (Math.atan2(x, -y) * 180) / Math.PI, away = (Math.atan2(place - 55, -10) * 180) / Math.PI;
    assert.ok(apart(falls, away) < 2, `button ${i}: the shade falls to ${falls}, and away from the light is ${away}`);
    assert.ok(apart((await numbers())[i], falls) < 1, `button ${i}: the page says ${(await numbers())[i]}, and the shadow falls to ${falls}`);
  }
  await step.getByLabel("Each button asks for itself").uncheck();
  await page.waitForTimeout(300);
  assert.equal(new Set(await numbers()).size, 1, "the three still have sides of their own");
});

test("each box of the dome takes one shadow out, and puts it back", async (t) => {
  const page = await open(t, "chromium"), { step, button } = await stepOf(page, "dome"), look = () => button.evaluate((node) => getComputedStyle(node, "::before").boxShadow), before = await look(), seen = new Set();
  for (const box of await step.locator('[data-box="off"]').all()) { await box.uncheck(); seen.add(await look()); await box.check(); assert.equal(await look(), before); }
  assert.equal(seen.size, 3);
  assert.ok(!seen.has(before));
});

test("the number for the words is the one of the painted button", async (t) => {
  const page = await open(t, "chromium", { deviceScaleFactor: 2 }), { step, button, numbers, light } = await stepOf(page, "words"), part = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const bright = ([r, g, b]) => 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b);
  for (const [color, isPressed] of [["hgtv", true], ["humu", false], ["humu", true], ["travel-channel", true]]) {
    await step.locator("select").selectOption(color);
    await step.getByLabel("Hold it down").setChecked(isPressed);
    await light(-60, -90);
    await page.waitForTimeout(500);
    const [said] = await numbers(), ink = bright(await button.evaluate((node) => { const pen = document.createElement("canvas").getContext("2d"); pen.fillStyle = getComputedStyle(node).color; pen.fillRect(0, 0, 1, 1); return [...pen.getImageData(0, 0, 1, 1).data]; }));
    const box = await button.evaluate((node) => { const range = document.createRange(); range.selectNodeContents(node); const { x, y, width, height } = range.getBoundingClientRect(); node.style.webkitTextFillColor = "#0000"; return { x, y, width, height }; }), at = await step.locator("iframe").boundingBox();
    const { data, info } = await sharp(await page.screenshot({ clip: { x: at.x + box.x, y: at.y + box.y, width: box.width, height: box.height } })).raw().toBuffer({ resolveWithObject: true });
    await button.evaluate((node) => { node.style.webkitTextFillColor = ""; });
    let worst = 99;
    for (let i = 0; i < data.length; i += info.channels) { const dot = bright(data.subarray(i, i + 3)); worst = Math.min(worst, (Math.max(ink, dot) + 0.05) / (Math.min(ink, dot) + 0.05)); }
    assert.ok(Math.abs(said - worst) < 0.3, `${color}${isPressed ? ", pressed" : ""}: the page says ${said}, and the painted button has ${worst.toFixed(2)}`);
  }
});

for (const engine of ENGINES)
  test(`${engine}: a press answers at once, turns round half-way without a jump, and forgets no press`, async (t) => {
    const page = await open(t, engine);
    const button = page.locator(".stage .raised-button");
    await button.hover();
    await page.waitForTimeout(200);
    await button.evaluate((node) => {
      globalThis.depths = [];
      node.addEventListener("pointerdown", () => { globalThis.pressedAt ??= performance.now(); }, true);
      const go = () => { depths.push([performance.now(), Number(getComputedStyle(node, "::before").getPropertyValue("--_depth"))]); requestAnimationFrame(go); };
      go();
    });
    await page.mouse.down();
    await page.waitForTimeout(500);
    await page.mouse.up();
    await page.waitForTimeout(500);
    const whole = await page.evaluate(() => depths.splice(0));
    const stepsOf = (all) => Math.max(...all.slice(1).map(([now, depth], i) => Math.abs(depth - all[i][1]) / Math.max(1, Math.round((now - all[i][0]) / 16.7))));
    await page.mouse.down();
    await page.waitForTimeout(60);
    await page.mouse.up();
    await page.waitForTimeout(500);
    const half = await page.evaluate(() => depths.splice(0));
    const first = whole.find(([, depth]) => depth !== 3.6);
    if (!reasonToSkipSpeedRun()) assert.ok(first[0] - await page.evaluate(() => pressedAt) < 60, "the press shows late");
    assert.ok(Math.abs(Math.min(...whole.map(([, depth]) => depth)) + 14.4) < 0.01, "a held press does not reach the bottom");
    assert.ok(stepsOf(half) <= stepsOf(whole) * 1.25, `a press let go half-way jumps by ${stepsOf(half)}, and a whole one by ${stepsOf(whole)}`);
    assert.equal(half.at(-1)[1], 3.6);
    for (let i = 0; i < 30; i++) { await page.mouse.down(); await page.mouse.up(); }
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => depths.at(-1)[1]), 3.6, "it does not come back after thirty presses");
  });

test("with less motion a press shows at once, and nothing moves before a hand comes", async (t) => {
  const calm = await open(t, "chromium", { reducedMotion: "reduce" });
  assert.equal(await calm.locator(".stage .raised-button").evaluate((node) => getComputedStyle(node, "::before").transitionProperty), "none");
  const page = await open(t, "chromium");
  const look = () => page.locator(".stage").screenshot();
  const before = await look();
  await page.waitForTimeout(1000);
  assert.ok(before.equals(await look()), "it moves by itself");
});

test("a turned button keeps its shade away from the light, also half-way", async (t) => {
  const page = await open(t, "chromium");
  const button = page.locator(".stage .raised-button");
  await button.evaluate((node) => { node.style.transition = "--thing-turn 1s linear"; getComputedStyle(node).rotate; node.style.setProperty("--thing-turn", "40deg"); });
  const seen = [];
  for (let i = 0; i < 6; i++) {
    const [turn, x, y] = await button.evaluate((node) => [parseFloat(getComputedStyle(node).rotate) || 0, ...[...getComputedStyle(node, "::before").boxShadow.matchAll(/(-?[\d.e-]+)px (-?[\d.e-]+)px -?[\d.e-]+px/g)].at(-1).slice(1).map(Number)]);
    seen.push(turn);
    assert.ok(apart((Math.atan2(x, -y) * 180) / Math.PI + turn, (Math.atan2(60, -90) * 180) / Math.PI) < 1, `turned by ${turn}`);
    await page.waitForTimeout(180);
  }
  assert.ok(seen.some((turn) => turn > 1 && turn < 39), "it was never half-way");
});

test("the button stands in line with the frames below it", async (t) => {
  for (const [width, height] of [[1151, 1063], [1512, 950], [412, 900]]) {
    const page = await open(t, "chromium", { viewport: { width, height } });
    const edges = await page.locator(".stage > .light-scene, .lesson-step:not(#limits) iframe").evaluateAll((all) => all.map((one) => { const { left, right } = one.getBoundingClientRect(); return `${left.toFixed(0)} to ${right.toFixed(0)}`; }));
    assert.equal(edges.length, 8);
    assert.equal(new Set(edges).size, 1, `at ${width} they stand at ${[...new Set(edges)].join(" and ")}`);
  }
});
