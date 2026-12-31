import assert from "node:assert/strict";
import { test } from "node:test";
import { nameProblems } from "./check-names.mjs";

const TOKENS = { "src/styles/thejase/tokens.css": "@layer tokens { :root { --thejase-color-text: #161616; --thejase-spacing-page: 1rem } }" };
const check = (file, css) => nameProblems({ ...TOKENS, [file]: css });
const TILE = "src/components/wall/Tile.astro";

test("a component that uses tokens and names of its own passes", () => {
  const css = '<style is:global>@property --_go { syntax: "<number>"; inherits: true; initial-value: 0 }\n@layer components { .tile { --_go: 1; opacity: var(--_go); color: var(--thejase-color-text) } }</style>';
  assert.deepEqual(check(TILE, css).problems, []);
});

for (const [name, css, reason] of [
  ["a name without an owner", "@layer page { a { --side: 1rem } }", /--side has no owner/],
  ["a token set outside the token file", "@layer page { a { --thejase-spacing-page: 0 } }", /may only be set in/],
  ["a token that does not exist", "@layer page { a { color: var(--thejase-color-tekst) } }", /--thejase-color-tekst does not exist/],
  ["a value that a token has", "@layer page { a { color: #161616 } }", /#161616 is --thejase-color-text/],
  ["a rule outside the layers", "a { color: red }", /outside the layers/],
  ["a number that is set as a length", '@property --_side { syntax: "<number>"; inherits: true; initial-value: 0 } @layer page { a { --_side: 1rem } }', /falls back without a word/],
])
  test(`catches ${name}`, () => assert.match(check(TILE, `<style is:global>${css}</style>`).problems.join("\n"), reason));

test("a private name that a second file sets or reads fails, and so does one that is registered for the whole page", () => {
  const sheet = (css) => `<style is:global>@layer page { ${css} }</style>`;
  const { problems } = nameProblems({
    ...TOKENS,
    [TILE]: `<style is:global>@property --_wide { syntax: "<length>"; inherits: true; initial-value: 0px }\n@layer page { a { --_wide: 1px; inline-size: var(--_wide); block-size: var(--_open) } }</style>`,
    "src/scripts/hold.js": 'tile.style.setProperty("--_open", "1rem");',
    "src/components/Card.astro": sheet("b { --_wide: 2; flex: var(--_wide) }"),
  });
  assert.match(problems.join("\n"), /Tile\.astro:\d+: --_open is read here and set in another file/);
  assert.match(problems.join("\n"), /hold\.js:1: --_open is set here and read in another file/);
  assert.match(problems.join("\n"), /Card\.astro:\d+: --_wide is registered for the whole page in src\/components\/wall\/Tile\.astro/);
});

test("an exhibit's older names are listed as open, and a token of the site inside one fails", () => {
  const { problems, open } = check("src/exhibits/humu/home-page/sheet.css", ":host { --tall: 1px; --humu-color-text: red; color: var(--thejase-color-text) }");
  assert.deepEqual(open, ["humu/home-page: 1 names without --humu- or --_"]);
  assert.match(problems.join("\n"), /shares nothing with the site/);
});

test("a script that reads the history by itself fails, and is sent to the one that may", () => {
  const read = 'const behind = window.navigation?.entries?.()[navigation.currentEntry.index - 1];\nhistory.back();';
  assert.match(nameProblems({ ...TOKENS, "src/scripts/move.js": read }).problems.join("\n"), /move\.js:1: navigation\.currentEntry reads the history.*wallBehind[\s\S]*move\.js:2: history\.back/);
  assert.deepEqual(nameProblems({ ...TOKENS, "src/scripts/order.js": read }).problems, []);
});

test("a class that two components style is caught, and a part that styles itself inside another passes", () => {
  const component = (markup, css) => `${markup}\n<style is:global>@layer components { ${css} }</style>`;
  const tile = { "src/components/wall/Tile.astro": component('<li class="tile" />', ".round { inset: 0 }") };
  const problems = (button) => nameProblems({ ...tile, "src/components/Button.astro": button }).problems.join("\n");
  assert.match(problems(component('<button class:list={["button", { round: isRound }, name]}>', ".button { &.round { padding: 0 } }")), /Button\.astro: the class round also gets the rules of \.round in .*Tile\.astro/);
  assert.doesNotMatch(problems(component('<button class:list={["button", { small: isRound }, name]}>', ".button { &.small { padding: 0 } }")), /also gets/);
});

test("a name that one part registers and another part of the page sets is caught", () => {
  const styled = (css) => `<style is:global>@layer components { .x { color: inherit } }\n${css}</style>`;
  const light = '@property --_light { syntax: "<angle>"; inherits: true; initial-value: 0deg }';
  const page = (imports) => ({
    "src/pages/index.astro": `---\n${imports}\n---\n`,
    "src/components/table/Table.astro": styled(`${light} @layer components { .table { --_light: 20deg; rotate: var(--_light) } }`),
    "src/components/wall/Tile.astro": styled("@layer components { .tile { --_light: 0.4; opacity: var(--_light) } }"),
  });
  const problems = (imports) => nameProblems(page(imports)).problems.join("\n");
  assert.match(problems('import Table from "../components/table/Table.astro";\nimport Tile from "../components/wall/Tile.astro";'), /Tile\.astro:2: --_light is registered as <angle> in .*Table\.astro/);
});

test("a name of the tile that nobody reads fails", () => {
  const files = (css) => ({ "src/components/wall/Tile.astro": `<style is:global>@layer components { .tile { ${css} } }</style>` });
  assert.match(nameProblems(files("--thejase-tile-nonsense: 1")).problems.join("\n"), /nobody reads --thejase-tile-nonsense/);
  assert.doesNotMatch(nameProblems(files("--thejase-tile-top: 1px; inset: var(--thejase-tile-top)")).problems.join("\n"), /nobody reads/);
});

test("a property that a component registers is known in every file", () => {
  const button = { "src/components/Button.astro": '<style is:global>\n@property --thejase-tertiary-rise { syntax: "<number>"; inherits: true; initial-value: 1 }\n</style>' };
  const list = { "src/site/controls.ts": 'export const PLAYABLE = { "--thejase-tertiary-rise": {} };' };
  assert.deepEqual(nameProblems({ ...button, ...list }).problems, []);
  assert.match(nameProblems(list).problems.join(), /--thejase-tertiary-rise does not exist/);
});

test("a component sets what the contract registers, and no other name of that kind", () => {
  const contract = { "src/styles/aspects/contract.css": '@property --thejase-relief { syntax: "flat | embossed"; inherits: false; initial-value: flat }' };
  const set = (name) => nameProblems({ ...TOKENS, ...contract, [TILE]: `<style>@layer components { .tile { ${name}: embossed } }</style>` }).problems;
  assert.deepEqual(set("--thejase-relief"), []);
  assert.match(set("--thejase-releif").join("\n"), /--thejase-releif does not exist/);
});
