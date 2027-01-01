import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import playwright from "playwright";
import { home } from "./in-browser.mjs";
import { reasonToSkipSpeedRun } from "./speed-on-call.mjs";

const ENGINES = ["chromium", "webkit", "firefox"];
const PAGE = "/labs/raised-button/";
const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8");
const FILE = read("small-things/code/raised-button.html");
const open = async (t, engine, options = {}) => {
  const browser = await playwright[engine].launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1151, height: 1063 }, ...options });
  await page.goto(home + PAGE);
  return page;
};
const shadeOf = (button) => button.evaluate((node) => {
  const [east, west, south, north, shade] = getComputedStyle(node, "::before").boxShadow.matchAll(/(-?[\d.e-]+)px (-?[\d.e-]+)px -?[\d.e-]+px/g);
  return shade.slice(1).map(Number);
});
const sidesOf = (button) => button.evaluate((node) => {
  const [east, west, south, north] = [...getComputedStyle(node, "::before").boxShadow.matchAll(/oklch\(([\d.]+)/g)].map(([, light]) => Number(light));
  return { east, west, south, north };
});
const apart = (one, other) => Math.abs((((one - other) % 360) + 540) % 360 - 180);

test("each part that the lesson shows is the part that runs, and both are the file that people copy", async (t) => {
  const page = await open(t, "chromium");
  const seen = [];
  for (const [i, part] of ["paper", "light", "edge", "relief", "turn", "borders"].entries()) {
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
  for (const part of ["light", "edge", "relief", "turn", "borders"]) {
    const step = page.locator(`#${part}`), button = step.locator("iframe").contentFrame().locator(".lamp-button");
    await step.locator("iframe").scrollIntoViewIfNeeded();
    const look = async () => {
      const pressed = part === "relief" && await button.evaluate((node) => { node.setAttribute("aria-pressed", "true"); return getComputedStyle(node, "::before").getPropertyValue("--_depth") !== ""; });
      await page.waitForTimeout(300);
      return JSON.stringify(await button.evaluate((node) => [getComputedStyle(node, "::before").boxShadow, getComputedStyle(node).borderTopWidth])) + pressed;
    };
    const before = await look();
    await step.locator("[data-switch]").uncheck();
    const without = await look();
    await step.locator("[data-switch]").check();
    assert.notEqual(without, before, `${part}: nothing changes without it`);
    assert.equal(await look(), before, `${part}: it does not come back`);
  }
});

test("the table of the browsers says what the browsers do", async (t) => {
  const measured = await Promise.all(ENGINES.map(async (engine) => {
    const browser = await playwright[engine].launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    await page.setContent(`<style>
      @property --state { syntax: "on | off"; inherits: false; initial-value: off }
      @property --count { syntax: "<number>"; inherits: false; initial-value: 0 }
      @property --sum { syntax: "<angle>"; inherits: true; initial-value: 0deg }
      #moves { --count: 0; transition: --count 10s linear } #moves.on { --count: 10 }
      #asks { --state: on } @container style(--state: on) { #asks::before { content: "yes" } }
      #math { width: calc(1px * pow(2, 3) * sin(90deg) + 1px * hypot(0, 3) * cos(0deg)) }
      #paint { color: red; color: oklch(from rgb(0 0 0) 1 c h) }
      #self { --state: on; width: 1px; width: if(style(--state: on): 7px; else: 3px) }
      #outer { --sum: 5deg } #inner { --sum: calc(inherit(--sum) + 2deg) }
    </style><i id="moves"></i><i id="asks"></i><div id="math"></div><div id="paint"></div><div id="self"></div><div id="outer"><i id="inner"></i></div>`);
    return page.evaluate(async () => {
      const style = (id, pseudo) => getComputedStyle(document.getElementById(id), pseudo);
      style("moves").getPropertyValue("--count");
      document.getElementById("moves").className = "on";
      await new Promise((done) => { setTimeout(done, 400); });
      const count = Number(style("moves").getPropertyValue("--count"));
      return [count > 0 && count < 10, style("asks", "::before").content === '"yes"', style("math").width === "11px", /^oklch\(1 0 /.test(style("paint").color), style("self").width === "7px", style("inner").getPropertyValue("--sum") === "7deg"];
    });
  }));
  const said = JSON.parse(read("content/raised-button/support.json"));
  assert.deepEqual(said.map((row) => ENGINES.map((engine) => row[engine])), said.map((_, i) => measured.map((engine) => engine[i])));
});

for (const engine of ENGINES)
  test(`${engine}: the lamp stays under the hand, and the shade falls away from it and grows with its distance`, async (t) => {
    const page = await open(t, engine);
    const scene = page.locator(".stage .lamp-scene"), lamp = scene.locator(".lamp"), button = scene.locator(".lamp-button");
    const { x, y, width, height } = await scene.boundingBox(), [middleX, middleY] = [x + width / 2, y + height / 2];
    const at = await lamp.boundingBox();
    /* A mouse stands on whole px, and two of the engines report no others. */
    const from = [Math.round(at.x + at.width / 2), Math.round(at.y + at.height / 2)], off = [at.x + at.width / 2 - from[0], at.y + at.height / 2 - from[1]];
    await page.mouse.move(...from);
    await page.mouse.down();
    const faults = [];
    for (const [right, down] of [[0, 0], [50, 0], [100, 0], [100, 100], [0, 100], [-70, 100], [-100, -20], [30, -100]]) {
      const hand = [Math.round(middleX + right), Math.round(middleY + down)];
      await page.mouse.move(...hand);
      const place = [hand[0] + off[0] - middleX, hand[1] + off[1] - middleY], shade = await shadeOf(button), box = await lamp.boundingBox();
      if (Math.hypot(box.x + box.width / 2 - middleX - place[0], box.y + box.height / 2 - middleY - place[1]) > 1) faults.push(`lamp at ${right}, ${down}: it is not under the hand`);
      if (place.some((one, i) => Math.abs(shade[i] + (6 * one) / 220) > 0.05)) faults.push(`lamp at ${right}, ${down}: the shade lies at ${shade}`);
    }
    await page.mouse.move(Math.floor(x + width) + 10, Math.round(middleY));
    const box = await lamp.boundingBox();
    if (box.x + box.width > x + width + 1) faults.push("the lamp leaves the scene");
    await page.mouse.up();
    assert.deepEqual(faults, []);
    const ranges = lamp.locator("input"), before = await shadeOf(button);
    for (const i of [0, 1]) {
      await ranges.nth(i).focus();
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowDown");
    }
    const after = await shadeOf(button);
    assert.ok(Math.abs(after[0] - before[0] - 120 / 220) < 0.01 && Math.abs(after[1] - before[1] + 120 / 220) < 0.01, `the arrow keys move the shade from ${before} to ${after}`);
  });

test("right under the lamp no side shines, and beside it the near side is light and the far side dark", async (t) => {
  const page = await open(t, "chromium");
  const scene = page.locator(".stage .lamp-scene"), button = scene.locator(".lamp-button");
  const hang = (x, y) => scene.evaluate((node, [x, y]) => { node.style.setProperty("--lamp-x", x); node.style.setProperty("--lamp-y", y); }, [x, y]);
  await hang(0, 0);
  const under = await sidesOf(button), paper = await button.evaluate((node) => { node.style.color = "oklch(from #f1f0ef l c h)"; return Number(getComputedStyle(node).color.match(/[\d.]+/)[0]); });
  assert.ok(under.east < paper, `a side shines right under the lamp: ${under.east} on paper of ${paper}`);
  assert.equal(new Set(Object.values(under).map((one) => one.toFixed(3))).size, 1, `the sides are not alike: ${JSON.stringify(under)}`);
  await hang(110, 0);
  const beside = await sidesOf(button);
  assert.ok(beside.east > under.east && beside.west < under.west, `${JSON.stringify(beside)} beside the lamp, and ${JSON.stringify(under)} under it`);
});

for (const engine of ENGINES)
  test(`${engine}: a press shows within 60 ms`, { skip: reasonToSkipSpeedRun() }, async (t) => {
    const page = await open(t, engine);
    const button = page.locator(".stage .lamp-button");
    await button.hover();
    await page.waitForTimeout(200);
    await button.evaluate((node) => {
      node.addEventListener("pointerdown", () => {
        const pressedAt = performance.now();
        const go = () => { if (getComputedStyle(node, "::before").getPropertyValue("--_depth").trim() === "6") requestAnimationFrame(go); else globalThis.shownAfter = performance.now() - pressedAt; };
        requestAnimationFrame(go);
      }, { capture: true, once: true });
    });
    await page.mouse.down();
    await page.waitForFunction(() => globalThis.shownAfter);
    assert.ok(await page.evaluate(() => shownAfter) < 60, "the press shows late");
  });

for (const engine of ENGINES)
  test(`${engine}: a press turns round half-way without a jump, and forgets no press`, async (t) => {
    const page = await open(t, engine);
    const button = page.locator(".stage .lamp-button");
    await button.hover();
    await page.waitForTimeout(200);
    await button.evaluate((node) => {
      globalThis.depths = [];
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
    assert.ok(Math.abs(Math.min(...whole.map(([, depth]) => depth)) + 6) < 0.01, "a held press does not reach the bottom");
    assert.ok(stepsOf(half) <= stepsOf(whole) * 1.25, `a press let go half-way jumps by ${stepsOf(half)}, and a whole one by ${stepsOf(whole)}`);
    assert.equal(half.at(-1)[1], 6);
    for (let i = 0; i < 30; i++) { await page.mouse.down(); await page.mouse.up(); }
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => depths.at(-1)[1]), 6, "it does not come back after thirty presses");
  });

test("with less motion a press shows at once, and nothing moves before a hand comes", async (t) => {
  const calm = await open(t, "chromium", { reducedMotion: "reduce" });
  assert.equal(await calm.locator(".stage .lamp-button").evaluate((node) => getComputedStyle(node, "::before").transitionProperty), "none");
  const page = await open(t, "chromium");
  const look = () => page.locator(".stage").screenshot();
  const before = await look();
  await page.waitForTimeout(1000);
  assert.ok(before.equals(await look()), "it moves by itself");
});

test("a turned button keeps its shade away from the lamp, also half-way", async (t) => {
  const page = await open(t, "chromium");
  const button = page.locator(".stage .lamp-button");
  await button.evaluate((node) => { node.style.transition = "--thing-turn 1s linear"; getComputedStyle(node).rotate; node.style.setProperty("--thing-turn", "40deg"); });
  const seen = [];
  for (let i = 0; i < 6; i++) {
    const [turn, x, y] = await button.evaluate((node) => [parseFloat(getComputedStyle(node).rotate) || 0, ...[...getComputedStyle(node, "::before").boxShadow.matchAll(/(-?[\d.e-]+)px (-?[\d.e-]+)px -?[\d.e-]+px/g)][4].slice(1).map(Number)]);
    seen.push(turn);
    assert.ok(apart((Math.atan2(x, -y) * 180) / Math.PI + turn, (Math.atan2(60, -90) * 180) / Math.PI) < 1, `turned by ${turn}`);
    await page.waitForTimeout(180);
  }
  assert.ok(seen.some((turn) => turn > 1 && turn < 39), "it was never half-way");
});
