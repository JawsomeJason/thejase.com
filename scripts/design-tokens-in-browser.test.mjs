import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { after, before, test } from "node:test";
import playwright from "playwright";
import { WINDOW } from "./css-value.mjs";
import { linkProblems } from "./design-md.mjs";
import { designTokens, inPx, listOf, readFiles, resolve } from "./design-tokens.mjs";
import { serve } from "./serve.mjs";

const ROOT = path.join(import.meta.dirname, "..");
const css = readFiles(ROOT);
const made = designTokens(css);
const PROBE = { color: "color:color(from VAR srgb r g b / alpha)", dimension: "margin-left:VAR", duration: "transition-duration:VAR", fontWeight: "font-weight:VAR", fontFamily: "font-family:VAR", typography: "font:VAR", gradient: "background-image:VAR" };
const SHADOWS = {
  embossed: '<button style="--thejase-relief:embossed;--thejase-elevation:var(--thejase-elevation-low);--thejase-lamp-fade:var(--thejase-lamp-fade-button)"></button>',
  debossed: '<button style="--thejase-relief:debossed;--thejase-elevation:var(--thejase-elevation-low);--thejase-lamp-fade:var(--thejase-lamp-fade-button)"></button>',
  tile: '<div class="tile formed formed-inside"></div>',
  field: '<div class="ask"><input class="formed formed-inside"></div>',
};
let browser, measured;

async function measure() {
  const page = await browser.newPage({ viewport: WINDOW });
  const style = `${css.tokens}${css.contract}${css.relief}${css.formed}${/<style[^>]*>([\s\S]*)<\/style>/.exec(css.contact)[1]}`;
  await page.setContent(`<!doctype html><style>@layer tokens, reset, base, components, materials;${style}</style><body style="font-size:16px"></body>`);
  const probes = listOf(made).filter(({ group }) => group !== "shadow").map(({ name, $type, $description = "" }) => {
    const number = $description.startsWith("In degrees") ? "rotate:VAR" : $description.startsWith("In em") ? "font-size:1000px;margin-left:VAR" : "margin-left:calc(VAR * 1px)";
    return { name, style: (PROBE[$type] ?? number).replace("VAR", `var(${name})`) };
  });
  return page.evaluate(([probes, shadows]) => {
    const put = (html) => { document.body.insertAdjacentHTML("beforeend", html); return document.body.lastElementChild; };
    const srgb = (color) => { const one = put("<i></i>"); one.style.color = `color(from ${color} srgb r g b / alpha)`; return getComputedStyle(one).color; };
    const values = Object.fromEntries(probes.map(({ name, style }) => {
      const { color, marginLeft, transitionDuration, fontWeight, fontFamily, fontSize, lineHeight, rotate, backgroundImage } = getComputedStyle(put(`<i style="${style}"></i>`));
      return [name, { color, marginLeft, transitionDuration, fontWeight, fontFamily, fontSize, lineHeight, rotate, backgroundImage }];
    }));
    const drawn = Object.fromEntries(Object.entries(shadows).map(([name, html]) => {
      const root = put(html), thing = root.querySelector("input") ?? root;
      const { boxShadow } = getComputedStyle(thing, thing.matches("input") ? undefined : "::before");
      return [name, boxShadow.split(/,(?![^(]*\))/).map((layer) => {
        const color = /[a-z]+\([^)]*\)/.exec(layer)[0];
        return { color: srgb(color), sizes: layer.replace(color, "").match(/-?[\d.e-]+px/g).map(parseFloat), inset: layer.includes("inset") };
      }).filter(({ color, sizes }) => !color.endsWith("/ 0)") && sizes.some(Boolean))];
    }));
    return { values, drawn };
  }, [probes, SHADOWS]);
}

const near = (one, other) => Math.abs(one - other) < 0.01;
const names = (text) => text.replaceAll('"', "").split(/,\s*/).join();
const partsOf = (color) => { const [r, g, b, alpha = 1] = color.replace("color(srgb", "").match(/-?[\d.]+(e-?\d+)?/g).map(Number); return { components: [r, g, b].map((part) => Math.min(1, Math.max(0, part))), alpha }; };
const sameColor = (mine, real) => { const { components, alpha } = partsOf(real); return components.every((part, at) => near(part, mine.components[at])) && near(alpha, mine.alpha); };

function faults(tokens) {
  const wrong = [];
  for (const { name, group, key, $type, $value, $description = "" } of listOf(tokens)) {
    const value = resolve(tokens, $value);
    const real = measured.values[name];
    const right = {
      color: () => sameColor(value, real.color),
      dimension: () => near(inPx(value), parseFloat(real.marginLeft)),
      duration: () => near(value.value, parseFloat(real.transitionDuration) * 1000),
      fontWeight: () => value === Number(real.fontWeight),
      fontFamily: () => value.join() === names(real.fontFamily),
      number: () => near(value, $description.startsWith("In degrees") ? parseFloat(real.rotate) : parseFloat(real.marginLeft) / ($description.startsWith("In em") ? 1000 : 1)),
      typography: () => value.fontFamily.join() === names(real.fontFamily) && value.fontWeight === Number(real.fontWeight) && near(inPx(value.fontSize), parseFloat(real.fontSize)) && near(value.lineHeight * inPx(value.fontSize), parseFloat(real.lineHeight)),
      gradient: () => {
        const stops = [...real.backgroundImage.matchAll(/rgb\(([^)]*)\)(?: ([\d.]+)%)?/g)].map(([, parts, place]) => ({ parts: parts.split(",").map((part) => part / 255), place }));
        return stops.length === value.length && stops.every(({ parts, place }, at) => parts.every((part, on) => near(part, value[at].color.components[on])) && near(value[at].position, place === undefined ? at / (stops.length - 1) : place / 100));
      },
      shadow: () => {
        const layers = measured.drawn[key];
        return layers.length === value.length && layers.every((layer, at) => {
          const mine = value[at];
          return sameColor(mine.color, layer.color) && mine.inset === layer.inset && [mine.offsetX, mine.offsetY, mine.blur, mine.spread].every((size, on) => near(inPx(size), layer.sizes[on] ?? 0));
        });
      },
    }[$type]();
    if (!right) wrong.push(`${group}.${key}`);
  }
  return wrong;
}

before(async () => { browser = await playwright.chromium.launch(); measured = await measure(); });
after(() => browser.close());

test("each token has the value that Chromium computes from the CSS", () => assert.deepEqual(faults(made), []));

test("a planted fault in a color, a size, a type style and a shadow is found", () => {
  const planted = structuredClone(made);
  planted.color.hint.$value.components[0] = 0.5;
  planted.spacing.md.$value.value = 1.1;
  planted.font.title.$value.fontSize = "{text.4xl}";
  planted.paper["light-warm"].$value[1].position = 0.5;
  planted.shadow.embossed.$value[1].blur.value = 9;
  planted.shadow.field.$value[0].inset = false;
  assert.deepEqual(faults(planted), ["color.hint", "paper.light", "paper.light-warm", "font.title", "spacing.md", "shadow.embossed", "shadow.field"]);
});

test("the page has one link to each file, the Tab key reaches all, and the build wrote these tokens", async () => {
  const site = await serve(path.join(ROOT, "dist"));
  const page = await browser.newPage();
  try {
    await page.goto(`${site.origin}/design-system/tokens/`);
    await page.locator(".body").evaluate((body) => { body.tabIndex = -1; body.focus(); });
    const answers = [];
    for (const name of ["Download the tokens as JSON", "Download the Figma file", "Download DESIGN.md"]) {
      const link = page.getByRole("link", { name, exact: true });
      assert.equal(await link.count(), 1, name);
      await page.keyboard.press("Tab");
      assert.ok(await link.evaluate((node) => node === document.activeElement), `the Tab key goes past "${name}"`);
      answers.push(await page.request.get(await link.evaluate((node) => node.href)));
    }
    const [json, fig, text] = answers;
    assert.equal(json.headers()["content-type"], "application/json");
    assert.deepEqual(await json.json(), made);
    assert.deepEqual(await fig.body(), readFileSync(path.join(ROOT, "public/design-system/thejase-design-system.fig")));
    assert.deepEqual(await text.body(), readFileSync(path.join(ROOT, "DESIGN.md")));
    assert.deepEqual(linkProblems(await text.text()), []);
  } finally {
    await page.close();
    site.close();
  }
});
