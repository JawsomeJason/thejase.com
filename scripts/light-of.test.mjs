import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { headLight } from "../src/light/head.ts";
import { flat, lightOf, lum, PAPER } from "../src/light/light-of.ts";
import { drawnLight, propertiesOf } from "../src/light/wear.ts";

const part = (value) => ((value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const partsOf = (css) => css.match(/\d+/g).map(Number), light = (css) => lum(partsOf(css).map(part));
const contrast = (one, other) => { const [low, high] = [one, other].sort((a, b) => a - b); return (high + 0.05) / (low + 0.05); };
const SKIES = Array.from({ length: 92 }, (_, i) => 90 - i).flatMap((height) => [-180, -60, 0, 60, 180].map((side) => ({ is: "day", sun: { height, side } })));
/* The darkest place of the paper in a window, and what a shade leaves of it. */
const CORNER = 0.79, SHADED = 0.83;

test("at every height and side of the sun the words keep their contrast on the darkest paper", () => {
  for (const sky of SKIES) {
    const all = propertiesOf(drawnLight(sky)), paper = light(all["--thejase-light-color"]) * PAPER * CORNER, at = `${sky.sun.height} degrees, side ${sky.sun.side}`;
    assert.ok(contrast(paper, light(all["--thejase-color-text"])) >= 7, `words at ${at}`);
    assert.ok(contrast(paper * SHADED, light(all["--thejase-color-text-muted"])) >= 4.5, `small words in a shade at ${at}`);
  }
});

test("the light changes smoothly from one degree to the next", () => {
  for (const side of [-60, 60]) for (let height = 60; height > -18; height -= 0.5) {
    const [one, next] = [height, height - 0.5].map((at) => { const now = lightOf({ is: at < -1.5 ? "night" : "day", sun: { height: at, side } }); return 116 * Math.cbrt(lum(flat(now)) * now.level * PAPER); });
    assert.ok(Math.abs(one - next) < 5, `${height} degrees: ${Math.abs(one - next).toFixed(1)}`);
  }
});

test("a night that somebody chose at noon is a night, and a day under the horizon is a day", () => {
  const paper = (sky) => { const now = lightOf(sky); return lum(flat(now)) * now.level; };
  assert.ok(paper({ is: "night", sun: { height: 50, side: 0 } }) < 0.1);
  assert.ok(paper({ is: "day", sun: { height: -30, side: 150 } }) > 0.4);
});

test("the first color of a page is the color that it keeps, at every height and side of the sun", () => {
  assert.ok(gzipSync(headLight).length < 700, `${gzipSync(headLight).length} bytes`);
  const put = {}, page = { documentElement: { style: { setProperty: (name, value) => { put[name] = value; } } } };
  const run = new Function("document", `return ${headLight}`)(page);
  const lightness = (css) => { const y = light(css); return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
  for (let height = -10; height <= 90; height += 0.5) for (let side = -180; side <= 180; side += 15) {
    run(height, side);
    const all = propertiesOf(drawnLight({ is: height < -1.5 ? "night" : "day", sun: { height, side } }));
    for (const name of Object.keys(put)) assert.ok(Math.abs(lightness(put[name]) - lightness(all[name])) <= 2, `${name} at ${height}, ${side}: ${put[name]} and ${all[name]}`);
  }
});

test("the sun and the sky give no tint, and a higher sun never makes the page darker", () => {
  for (const side of [-60, 0, 60]) {
    let before = 0;
    for (let height = -18; height <= 90; height += 0.5) {
      const now = propertiesOf(drawnLight({ is: height < -1.5 ? "night" : "day", sun: { height, side } }))["--thejase-light-color"], [r, g, b] = partsOf(now);
      assert.ok(r === g && g === b, `${now} at ${height}`);
      assert.ok(r >= before, `${height} degrees, side ${side}: ${r} after ${before}`);
      before = r;
    }
  }
});
