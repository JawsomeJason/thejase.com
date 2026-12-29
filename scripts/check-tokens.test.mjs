import assert from "node:assert/strict";
import test from "node:test";
import { tokenProblems } from "./check-tokens.mjs";

const files = {
  "src/styles/tokens/primitive.css": "@layer tokens { :root { --teal-300: #5eead4 } }",
  "src/styles/tokens/semantic.css": `@layer tokens {
  :root {
    --color-surface: light-dark(#fff, #000);
    --color-text: var(--teal-300);
    --color-sheet: var(--teal-300);
    --spacing-md: 1.5rem;
    --text-md: 1rem;
    --weight-strong: 600;
    --duration-fast: 160ms;
  }
}`,
  "src/styles/components/card.css": `@import "../layers.css"; @layer components {
  /* 13px and #f00 are fine in a comment */
  .card {
    --card-size: 13px;
    padding: var(--spacing-md); inline-size: calc(100% - var(--card-size));
    grid-template-columns: minmax(0, 1fr) auto;
    &:hover { color: var(--color-text) }
    &::before { content: "13px; red" }
    @container page (width >= 56.25rem) { transition: opacity var(--duration-fast) }
    @media (forced-colors: active) { border-color: CanvasText }
  }
}`,
  "src/styles/components/list-row.css": '@import "../layers.css"; .list-row { --list-gap: 1px; --list-row-size: 2px; font-weight: var(--weight-strong) }',
  "src/styles/page/about.css": ".about { --about-gap: 1px; margin: var(--about-gap) }",
  "src/styles/base.css": "@font-face { font-family: Handoff; font-weight: 400 640 }",
  "src/components/Card.astro": `<article class="card" style="--card-size: 2rem">--color-surface</article>`,
};

const plant = (file, from, to) => {
  assert.ok(files[file].includes(from), `nothing to replace: ${from}`);
  return tokenProblems({ ...files, [file]: files[file].replace(from, to) });
};
const CARD = "src/styles/components/card.css";
const MARKUP = "src/components/Card.astro";
const PAGE = "src/styles/page/about.css";

test("values from tokens pass, and old Memphis and Labs styles are skipped", () => {
  assert.deepEqual(tokenProblems(files), []);
});

for (const [mistake, file, from, to, reason] of [
  ["a primitive in a component", CARD, "var(--color-text)", "var(--teal-300)", `${CARD}:7: --teal-300 is tier 1`],
  ["a raw color", CARD, "color: var(--color-text)", "color: #f00", `${CARD}:7: typed value #f00`],
  ["a raw size", CARD, "padding: var(--spacing-md)", "padding: 13px", `${CARD}:5: typed value 13px`],
  ["a misspelled token", CARD, "--color-text", "--color-txet", `${CARD}:7: --color-txet does not exist`],
  ["an odd container query", CARD, "56.25rem", "700px", `${CARD}:9: 700px is not an allowed query`],
  ["a misspelled token in markup", MARKUP, "--color-surface", "--color-sufrace", `${MARKUP}:1: --color-sufrace does not exist`],
  ["a named color", CARD, "color: var(--color-text)", "color: red", `${CARD}:7: typed value red`],
  ["a raw size in markup", MARKUP, "--card-size: 2rem", "padding: 13px", `${MARKUP}:1: inline style`],
  ["an odd media query", CARD, "@container page (width >= 56.25rem)", "@media (min-width: 700px)", `${CARD}:9: 700px is not an allowed query`],
  ["a size off the scale", CARD, "padding: var(--spacing-md)", "padding: 1rem", `${CARD}:5: typed value 1rem`],
  ["a primitive in markup", MARKUP, "--color-surface", "var(--teal-300)", `${MARKUP}:1: --teal-300 is tier 1`],
  ["a component property without the component's name", CARD, "--card-size: 13px;", "--card-size: 13px; --size: 1px;", `${CARD}:4: --size is not named for this file (start it with --card-)`],
  ["a page property without the page's name", PAGE, "--about-gap: 1px;", "--about-gap: 1px; --gap: 1px;", `${PAGE}:1: --gap is not named for this file (start it with --about-)`],
  ["a typed weight", CARD, "color: var(--color-text)", "font-weight: 600", `${CARD}:7: typed value 600`],
  ["a weight keyword", CARD, "color: var(--color-text)", "font-weight: Bold", `${CARD}:7: typed value Bold`],
  ["a weight in the font shorthand", CARD, "color: var(--color-text)", "font: 600 var(--text-md) serif", `${CARD}:7: typed value 600`],
])
  test(`catches ${mistake}`, () => {
    const found = plant(file, from, to);
    assert.equal(found.length, 1, found.join("\n"));
    assert.ok(found[0].startsWith(reason), found[0]);
  });

test("asks for the full name when two files share a first word", () => {
  const other = { "src/styles/components/list-item.css": '@import "../layers.css"; .list-item { --list-item-gap: 1px }' };
  assert.deepEqual(tokenProblems({ ...files, ...other }), [
    "src/styles/components/list-row.css:1: --list-gap is not named for this file (start it with --list-row-)",
  ]);
});

test("catches a component stylesheet without the layer order", () => {
  assert.equal(plant(CARD, '@import "../layers.css"; ', "").length, 1);
});

test("catches the other ways around a token", () => {
  for (const [from, to] of [
    ["var(--duration-fast)", "0.2s"],
    ["color: var(--color-text)", "color: CanvasText"],
    ["color: var(--color-text)", "color: color-mix(in srgb, var(--color-text), transparent)"],
    ["color: var(--color-text)", "line-height: 1.3"],
    ["color: var(--color-text)", "margin: -.5em"],
    ["color: var(--color-text)", "mask: linear-gradient(red, blue)"],
    ["--card-size: 13px;", "--color-text: 13px; --card-size: 0;"],
    ["var(--color-text)", "var(--other-size)"],
  ]) {
    const other = { "src/styles/components/other.css": '@import "../layers.css"; .other { --other-size: 1px }' };
    const planted = files[CARD].replace(from, to);
    assert.notEqual(planted, files[CARD], from);
    assert.equal(tokenProblems({ ...files, ...other, [CARD]: planted }).length, 1, to);
  }
  for (const markup of [
    '<p style="--color-text: red">',
    '<p style="--unknown: 1">',
    '<path fill="#f00">',
    "<style>",
  ])
    assert.equal(tokenProblems({ ...files, [MARKUP]: markup }).length, 1, markup);
});

test("lets harmless code through", () => {
  const script = "// run with --frozen-lockfile\nindex--;";
  const spacing = files[CARD].replace("color: var(--color-text)", "letter-spacing: 0");
  assert.deepEqual(tokenProblems({ ...files, "src/components/a.js": script, [CARD]: spacing }), []);
});
