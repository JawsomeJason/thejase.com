import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import playwright from "playwright";
import sharp from "sharp";
import { home } from "./in-browser.mjs";
import { domeAcross } from "./light-model.mjs";

const SUNS = [[0, 84], [0, 45], [180, 30], [330, 25], [45, 23]], RAD = Math.PI / 180;
const MOST = 21, MEAN = 3.5;
const BRANDS = [...readFileSync(new URL("../src/site/brands.ts", import.meta.url), "utf8").matchAll(/^ {2}"?([\w-]+)"?: \{ color: "(#\w+)", onColor: "(#\w+)"(.*)\},$/gm)].map(([, name, color, ink, rest]) => {
  const of = (key) => new RegExp(`${key}: ([\\d.]+)`).exec(rest)?.[1], more = [["mostPaper", "paper-most"], ["wordsApart", "label-apart"], ["groundApart", "ground-apart"]].flatMap(([key, property]) => (of(key) ? [`--thejase-${property}:${of(key)}`] : []));
  return { name, style: [`--thejase-color-brand:${color}`, `--thejase-color-on-brand:${ink}`, ...more].join(";") };
});
const STATES = ["rest", "raised", "pressed"], ROLES = ["primary", "secondary", "tertiary"];

async function bench(t, grounds, planted = "") {
  const browser = await playwright.chromium.launch({ args: ["--use-angle=metal"] });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 760, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await page.goto(new URL("/contact/", home).href);
  await page.evaluate(([grounds, planted, STATES, ROLES]) => {
    document.head.insertAdjacentHTML("beforeend", `<style>:root{--thejase-paper-grain:none!important;--thejase-paper-light:none!important;--thejase-paper-hour:none!important}*{transition:none!important}.bench{position:absolute;z-index:99;inset:0 0 auto 0;background:#f1f0ef}.bench>div{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;justify-items:center;padding:20px;background:var(--thejase-color-brand)}.bench .button[data-state=raised],.bench .button[data-state=pressed]{--thejase-elevation:var(--thejase-dome-height)!important}.bench [data-variant=tertiary]:not([data-state=rest]){--thejase-surface:var(--_top)!important}${planted}</style>`);
    document.body.insertAdjacentHTML("beforeend", `<div class="bench">${grounds.map(({ name, style }) => `<div data-brand="${name}" style="${style}">${ROLES.flatMap((role) => STATES.map((state) => `<button type="button" class="button" data-variant="${role}" data-state="${state}"${state === "pressed" ? ' aria-pressed="true"' : ""}>${role}</button>`)).join("")}</div>`).join("")}</div>`);
  }, [grounds, planted, STATES, ROLES]);
  await page.waitForTimeout(600);
  const buttons = await page.evaluate(() => [...document.querySelectorAll(".bench .button")].map((node) => {
    const pen = new OffscreenCanvas(1, 1).getContext("2d"), words = document.createRange(), box = node.getBoundingClientRect();
    words.selectNodeContents(node);
    pen.fillStyle = getComputedStyle(node).color;
    pen.fillRect(0, 0, 1, 1);
    const { x, y, width, height } = words.getBoundingClientRect(), top = box.y + scrollY + Number.parseFloat(getComputedStyle(node, "::before").top);
    return { name: `${node.dataset.variant} of ${node.parentElement.dataset.brand}, ${node.dataset.state}`, state: node.dataset.state, ink: [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3), words: [x, y + scrollY, width, height], middle: box.x + box.width / 2, top, bottom: top + 32 };
  }));
  await page.addStyleTag({ content: ".bench .button{color:#0000!important}" });
  const under = async ([side, high]) => {
    await page.evaluate(([side, high]) => { for (const node of document.querySelectorAll(".bench .button")) { node.style.setProperty("--thejase-light-azimuth", `${side}deg`); node.style.setProperty("--thejase-light-altitude", `${high}deg`); } }, [side, high]);
    await page.waitForTimeout(120);
    const { data, info } = await sharp(await page.locator(".bench").screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    return (x, y) => { const at = (Math.floor(y * 2) * info.width + Math.floor(x * 2)) * 3; return [data[at], data[at + 1], data[at + 2]]; };
  };
  return { buttons, under };
}

test("the dome of a button is the curve and the light that the owner chose, raised and pressed", async (t) => {
  const { buttons, under } = await bench(t, [{ name: "gray", style: "--thejase-color-brand:#808080;--thejase-color-on-brand:#808080" }], ".bench .button::before{background-color:#808080!important}"), misses = [];
  for (const sun of SUNS) {
    const dot = await under(sun), [right, down] = [Math.sin(sun[0] * RAD), -Math.cos(sun[0] * RAD)].map((part) => (part * 2) / Math.tan(sun[1] * RAD));
    for (const { name, state, middle, top, bottom } of buttons.filter((one) => one.name.startsWith("secondary") && one.state !== "rest")) for (const [edge, way] of [[top, -1], [bottom, 1]]) {
      const at = Array.from({ length: 40 }, (_, i) => -15.25 + i / 2).filter((a) => Math.abs(a) > 1);
      const want = domeAcross({ rises: state === "pressed" ? -14.4 : 3.6, slant: way * down, along: right, at }), off = at.map((a, i) => Math.abs(dot(middle, edge + way * a)[1] - Math.min(255, 128 * want[i])));
      misses.push({ name: `${name}, sun at ${sun}, ${way > 0 ? "below" : "above"}`, most: Math.max(...off), mean: off.reduce((sum, one) => sum + one, 0) / off.length });
    }
  }
  t.diagnostic(`the largest miss is ${Math.max(...misses.map(({ most }) => most)).toFixed(0)} of 255, and the largest mean ${Math.max(...misses.map(({ mean }) => mean)).toFixed(1)}`);
  assert.deepEqual(misses.filter(({ most, mean }) => most > MOST || mean > MEAN).map(({ name, most, mean }) => `${name}: ${most.toFixed(0)} at the most and ${mean.toFixed(1)} on average`), []);
});

const part = (value) => ((value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4), light = ([r, g, b]) => 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(b);
const eye = (dot) => Math.cbrt(light(dot));
async function weakOn(t, grounds, planted) {
  const { buttons, under } = await bench(t, grounds, planted), least = new Map(), edges = new Map();
  for (const sun of SUNS) {
    const dot = await under(sun);
    for (const { name, state, ink, words: [x, y, width, height], middle, top, bottom } of buttons) {
      for (let down = y + 3; down < y + height - 3; down += 0.5) for (let across = x; across < x + width; across += 1) { const [low, high] = [light(ink), light(dot(across, down))].sort((a, b) => a - b); least.set(name, Math.min(least.get(name) ?? 99, (high + 0.05) / (low + 0.05))); }
      if (state !== "rest" || !name.startsWith("secondary")) continue;
      const step = Math.max(...[[top, -1], [bottom, 1]].map(([edge, way]) => { const across = Array.from({ length: 17 }, (_, i) => eye(dot(middle, edge + way * (4 - i / 2)))); return Math.max(...across) - Math.min(...across); }));
      edges.set(name, Math.min(edges.get(name) ?? 9, step));
    }
  }
  return { words: [...least].filter(([, ratio]) => ratio < 4.5).map(([name, ratio]) => `${name}: ${ratio.toFixed(2)} to 1`), edges: [...edges].filter(([, step]) => step < 0.035).map(([name, step]) => `${name}: ${step.toFixed(3)}`), found: least.size };
}

test("the words on every button keep 4.5 to 1 on every company color, and a quiet color still shows the edge", async (t) => {
  const { words, edges, found } = await weakOn(t, [{ name: "paper", style: "" }, ...BRANDS]);
  assert.equal(found, (BRANDS.length + 1) * ROLES.length * STATES.length);
  assert.deepEqual(words, []);
  assert.deepEqual(edges, []);
});

test("without its repairs the words of HGTV are too weak, and Travel Channel has no edge", async (t) => {
  const hgtv = BRANDS.find(({ name }) => name === "hgtv"), travel = BRANDS.find(({ name }) => name === "travel-channel");
  const { words, edges } = await weakOn(t, [{ ...hgtv, style: hgtv.style.replace(/;--thejase-(label|ground)-apart:[\d.]+/g, "") }, travel], ".bench .button{--_apart:0!important}.bench .button::before{--_dome-foot:#0000!important}");
  assert.ok(words.some((one) => one.includes("hgtv")), "the words of HGTV pass");
  assert.ok(edges.some((one) => one.includes("travel-channel")), "Travel Channel has an edge");
});

test("on the paper of the site every raised button but the main one has the color of the paper", async (t) => {
  const browser = await playwright.chromium.launch({ args: ["--use-angle=metal"] });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1151, height: 900 }, reducedMotion: "reduce" });
  await page.goto(new URL("/contact/", home).href);
  await page.evaluate(() => document.querySelector("main").insertAdjacentHTML("beforeend", `<div class="probe" style="position:fixed;z-index:9;left:80px;top:600px;display:flex;gap:80px"><button type="button" class="button" data-variant="secondary"></button><button type="button" class="button" data-variant="tertiary"></button></div>`));
  await page.addStyleTag({ content: ".probe .button{inline-size:120px}" });
  await page.waitForTimeout(600);
  for (const variant of ["secondary", "tertiary"]) {
    const button = page.locator(`.probe [data-variant="${variant}"]`), { x, y, width, height } = await button.boundingBox();
    await button.focus();
    await page.keyboard.press("Shift");
    await button.hover();
    await page.waitForTimeout(500);
    const { data, info } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const mean = (left, top) => [0, 1, 2].map((part) => { let sum = 0; for (let j = 0; j < 12; j++) for (let i = 0; i < 40; i++) sum += data[((Math.round(top) + j) * info.width + Math.round(left) + i) * info.channels + part]; return sum / 480; });
    const top = mean(x + width / 2 - 20, y + height / 2 - 6), paper = mean(x + width / 2 - 20, y + height + 30), off = Math.max(...top.map((part, at) => Math.abs(part - paper[at])));
    assert.ok(off < 9, `the middle of the ${variant} is ${off.toFixed(0)} of 255 off the paper beside it`);
  }
});

test("the values of the dome are those that the owner chose", async () => {
  const contract = readFileSync(new URL("../src/styles/aspects/contract.css", import.meta.url), "utf8");
  for (const [name, value] of [["height", "3.6"], ["reach", "2"], ["strength", "1.8"]]) assert.match(contract, new RegExp(`--thejase-dome-${name} \\{[^}]*initial-value: ${value.replace(".", "\\.")} \\}`));
});
