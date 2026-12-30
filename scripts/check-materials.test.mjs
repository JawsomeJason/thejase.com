import assert from "node:assert/strict";
import { test } from "node:test";
import { materialProblems } from "./check-materials.mjs";

const inCard = (css) => ({ "src/components/Card.astro": `<div class="card"></div>\n<style is:global>\n.card { ${css} }\n</style>` });

test("a shadow, a foil or a lamp outside the materials fails, and the message names the class", () => {
  for (const [css, name] of [
    ["box-shadow: 0 2px 8px rgb(0 0 0 / 0.2)", "formed"],
    ["filter: drop-shadow(0 1px 2px #000)", "formed"],
    ["background: linear-gradient(in oklch longer hue, red, red)", "foiled"],
    ["background-clip: text", "foiled"],
  ]) {
    const [problem, ...more] = materialProblems(inCard(css));
    assert.match(problem, /^src\/components\/Card\.astro:3: /);
    assert.ok(problem.includes(`"${name}"`), problem);
    assert.equal(more.length, 0);
  }
  const lamp = { "src/scripts/card.js": 'card.style.setProperty("--thejase-light-x", 1);' };
  assert.match(materialProblems(lamp)[0], /turnLamp/);
});

test("a line, a ring, a material and the interface of a company pass", () => {
  assert.deepEqual(materialProblems(inCard("box-shadow: 0 0 0 2px #000, inset 0 0 0 1px var(--_line)")), []);
  assert.deepEqual(materialProblems({ "src/styles/materials/formed.css": ".formed { box-shadow: 0 2px 8px #000 }", "src/exhibits/hgtv/mvp/page.css": ".menu { box-shadow: 0 2px 8px #000 }" }), []);
});
