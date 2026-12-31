import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { BEFORE, windowProblems } from "./check-windows.mjs";
import { readSources } from "./read-css.mjs";

const files = readSources(path.join(import.meta.dirname, ".."));
const TABLE = "src/exhibits/clover-health/plans/sheet.css";
const planted = (css, file = TABLE) => windowProblems({ ...files, [file]: `${files[file] ?? ""}\n${css}` });

test("each exhibit keeps the rule for windows, or stands on the list of the older ones", () => {
  assert.ok(TABLE in files);
  assert.deepEqual(windowProblems(files), []);
});

for (const [what, css] of [
  ["a media query for the width", "@media (min-width: 768px) { .page { padding: 64px } }"],
  ["a media query with a range", "@media screen and (600px <= width < 1100px) { .page { padding: 64px } }"],
  ["a zoom", ".page { zoom: .75 }"],
  ["a zoom in a container query", "@container site (min-width: 600px) { .page{zoom:.75} }"],
  ["a scale on the content", ".page { scale: .75 }"],
  ["a transform that scales the content", ":host(.used) .site { color: red; transform: translate(0) scale(.75) }"],
  ["a scale that follows the window", ".table { scale: calc(100cqw / 900px) }"],
]) test(`red: ${what}`, () => assert.equal(planted(css).length, 1));

test("red: the style block of an exhibit's entry", () => assert.equal(planted("<style>@media (max-width: 400px) { p { margin: 0 } }</style>", "src/exhibits/clover-health/plans/index.astro").length, 1));
test("red: a file on the list that keeps the rule", () => {
  const [file] = BEFORE;
  assert.match(windowProblems({ ...files, [file]: ".page { color: red }" }).join("\n"), /Take it out of BEFORE/);
});

for (const css of ["@container site (min-width: 768px) { .page { padding: 64px } }", "@media (prefers-reduced-motion: reduce) { .page { transition: none } }", ".page { zoom: 1 }", ".button:active { scale: .98 }", ".button { cursor: zoom-in }", "/* no zoom: .5 here */"])
  test(`green: ${css}`, () => assert.deepEqual(planted(css), []));
test("green: a page of the site itself", () => assert.deepEqual(planted("@media (min-width: 768px) { p { margin: 0 } }", "src/styles/company.css"), []));
