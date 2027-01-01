import assert from "node:assert/strict";
import { test } from "node:test";
import { printProblems, withoutUnusedPrint } from "./printed-logos.mjs";

const WEAVE = '\n    --thejase-paper-weave: url("data:image/webp;base64,AA+/=") 0 0 / 256px 1px no-clip intersect, url("data:image/webp;base64,BB==") 0 0 / 1px 256px no-clip;\n    --thejase-color-print: light-dark(color(from var(--x) srgb-linear min(1, r) g b), #fff);';
const TILE = '<li class="tile brand-surface" data-brand="humu"><svg class="company-logo"></svg></li>', STRIP = '<span class="strip brand-surface stack"><svg class="company-logo"></svg></span>';
const page = (weave, body) => `<style>:root {\n    --one: 1px;${weave}\n    --two: 2px;\n}</style><body>${body}</body>`;

test("a page keeps the strips of thread and the inks only with a printed logo", () => {
  assert.equal(withoutUnusedPrint(page(WEAVE, TILE)), page(WEAVE, TILE));
  for (const body of ["<h1>x</h1>", STRIP]) for (const weave of [WEAVE, WEAVE + WEAVE]) assert.equal(withoutUnusedPrint(page(weave, body)), page("", body));
  for (const good of [page(WEAVE, TILE), page("", STRIP), page("", "")]) assert.deepEqual(printProblems(good), []);
});
test("red: a printed logo without the strips and the ink", () => assert.match(printProblems(page("", TILE)).join(), /a printed logo without the strips.*a printed logo without the inks/));
test("red: the strips and the inks on a page without a printed logo", () => assert.match(printProblems(page(WEAVE, STRIP)).join(), /carries the strips.*carries the inks/));
