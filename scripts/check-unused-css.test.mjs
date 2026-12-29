import assert from "node:assert/strict";
import { test } from "node:test";
import { unusedCss } from "./check-unused-css.mjs";

const SITE = {
  "src/styles/layers.css": "@layer reset, components, page;",
  "src/styles/page/turn.css": "@layer page {\n  ::view-transition-old(*) { animation: none }\n}",
};
const check = (style, markup = "<script>classList.add(\"in\")</script>") => unusedCss({ ...SITE, "src/components/Tile.astro": `${markup}\n<style is:global>\n${style}\n</style>` });

test("a rule of a component that a later layer always beats fails, with the file and the line that win", () => {
  const [problem, ...more] = check("@layer components {\n  html.in { &::view-transition-old(root) { animation-name: near } }\n}");
  assert.match(problem, /^src\/components\/Tile\.astro:4: animation-name of html\.in::view-transition-old\(root\) never applies, because src\/styles\/page\/turn\.css:2 sets it in the later layer page$/);
  assert.deepEqual(more, []);
});

test("the same rule in the later layer passes, and so does one that only sometimes loses", () => {
  assert.deepEqual(check("@layer page { html.in::view-transition-old(root) { animation-name: near } }"), []);
  assert.deepEqual(unusedCss({ ...SITE, "src/styles/page/turn.css": "@layer page { @media print { ::view-transition-old(*) { animation: none } } }", "src/components/Tile.astro": "<style>@layer components { ::view-transition-old(root) { animation: near } }</style>" }), []);
});

test("a class that nothing has and keyframes that nothing plays fail", () => {
  assert.deepEqual(check("@layer page { .gone { color: red } @keyframes away { to { opacity: 0 } } }").map((line) => line.replace(/^[^ ]+ /, "")), ["no page and no script has the class gone", "nothing plays the keyframes away"]);
});

test("a class that a script puts together counts as used", () => {
  assert.deepEqual(check("@layer page { .way-next, .big-tile { color: red } }", "<script>root.classList.add(`way-${rel}`, `${kind}-tile`)</script>"), []);
});

test("a rule with brackets inside brackets is read whole", () => {
  assert.match(check("@layer components { :is(.in, .in:not(.in))::view-transition-old(root) { animation: near } }")[0], /never applies/);
});
