import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fontNames, fontProblems, reservedNames, siteFontsInExhibits } from "./check-fonts.mjs";

const LIST = `| Font | Copyright | Where |
| Slab, as "Country Slab" | Copyright 2010, with Reserved Font Name 'Slab One' | brands |
| Plain | Copyright 2020 | brands |`;
const check = (names, licenseTexts = []) => fontProblems({ namesByFile: { "a.woff2": names }, licenseTexts, list: LIST }).join("\n");

test("reads the names of a real file", () => {
  const names = fontNames(readFileSync(new URL("../src/assets/fonts/lcars/resume-narrow-400.woff2", import.meta.url)));
  assert.equal(names[1], "Resume Narrow");
  assert.deepEqual(reservedNames(names[0]), ["Antonio"]);
});

for (const [name, names, licenses, reason] of [
  ["a name that the file itself reserves", { 0: 'Copyright, with Reserved Font Name "Plain"', 1: "Plain" }, [], /reserves "Plain"/],
  ["a name that only the license text reserves", { 0: "Copyright", 1: "Plain Bold" }, ["Copyright, with Reserved Font Name 'Plain'"], /reserves "Plain"/],
  ["a reserved name that is left in the full name", { 1: "Country Slab", 4: "SlabOne-Bold" }, [], /reserves "Slab One"/],
  ["a font that nobody listed", { 1: "Other" }, [], /has no line for "Other"/],
])
  test(`catches ${name}`, () => assert.match(check(names, licenses), reason));

for (const [name, names] of [
  ["a font with another name", { 0: "Copyright, with Reserved Font Name 'Slab One'", 1: "Country Slab" }],
  ["a font without a reserved name, also in one weight", { 1: "Plain Bold" }],
])
  test(`passes ${name}`, () => assert.equal(check(names), ""));

test("catches a font of the site behind the font of an exhibit", () => {
  const sources = (list) => ({
    "src/styles/thejase/fonts.css": '@font-face { font-family: "Plain"; src: url(plain.woff2) }',
    "src/exhibits/shop/sheet.css": `@font-face{font-family:"Old Plain";src:url(old.woff2)} h1{font:400 1em ${list}}`,
  });
  assert.match(siteFontsInExhibits(sources('"Old Plain",Plain,serif')).join(), /"Plain" after "Old Plain"/);
  assert.deepEqual(siteFontsInExhibits(sources('"Old Plain",Georgia,serif')), []);
  assert.deepEqual(siteFontsInExhibits(sources('"Trebuchet MS", "Plain", serif')), []);
});
