import assert from "node:assert/strict";
import { test } from "node:test";
import { logoProblems, materialProblems } from "./check-materials.mjs";

const inCard = (css) => ({ "src/components/Card.astro": `<div class="card"></div>\n<style is:global>\n.card { ${css} }\n</style>` });

test("a shadow, a foil or a lamp outside the materials fails, and the message names the class", () => {
  for (const [css, name] of [
    ["box-shadow: 0 2px 8px rgb(0 0 0 / 0.2)", "--thejase-relief"],
    ["filter: drop-shadow(0 1px 2px #000)", "--thejase-relief"],
    ["background: linear-gradient(in oklch longer hue, red, red)", "foil-sheet"],
    ["background-clip: text", "--thejase-ink"],
    ["box-shadow: var(--_shadow)", "--thejase-relief"],
    ["transform: perspective(900px) rotateX(4deg)", "parallax"],
  ]) {
    const [problem, ...more] = materialProblems(inCard(css));
    assert.match(problem, /^src\/components\/Card\.astro:3: /);
    assert.ok(problem.includes(`"${name}"`), problem);
    assert.equal(more.length, 0);
  }
  const lamp = { "src/scripts/card.js": 'card.style.setProperty("--thejase-light-x", 1);' };
  assert.match(materialProblems(lamp)[0], /the one lamp/);
});

test("a script that writes a shadow by hand fails", () => {
  assert.match(materialProblems({ "src/scripts/card.js": 'card.style.boxShadow = "0 2px 8px #000";' })[0], /the flag "--thejase-relief"/);
});

test("a line, a ring, a material and the interface of a company pass", () => {
  assert.deepEqual(materialProblems(inCard("box-shadow: 0 0 0 2px #000, inset 0 0 0 1px var(--_line)")), []);
  assert.deepEqual(materialProblems({ "src/styles/materials/formed.css": ".tile { box-shadow: 0 2px 8px #000 }", "src/exhibits/hgtv/mvp/page.css": ".menu { box-shadow: 0 2px 8px #000 }" }), []);
});

test("a picture that can show its logo beside the logo of the tile is caught", () => {
  const picture = (css, html = '<div class="logo"></div>') => logoProblems({ "src/exhibits/hgtv/home-page/sheet.css": css, "src/exhibits/hgtv/home-page/markup.html": html });
  const right = ".logo{width:9px;display:var(--thejase-tile-own-logo, grid)}";
  assert.deepEqual(picture(right), []);
  assert.deepEqual(picture(`${right} @container site (max-height:64px){.logo{display:none} .logo svg{display:block}}`), []);
  assert.match(picture(".logo{width:9px}")[0], /needs display/);
  assert.match(picture(`${right}\n@container site (max-height:64px){.bar .logo{display:flex}}`)[0], /^src\/exhibits\/hgtv\/home-page\/sheet\.css:2: flex shows a logo/);
  assert.match(picture(right, '<div class="logo"></div><b class="wordmark"></b>')[0], /second logo/);
  assert.match(picture(right, "<svg></svg>")[0], /no part/);
});
