import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { runHeadings } from "./headings-code.mjs";

const { Section, Heading, H1, H2, H3, H4, H5, H6 } = runHeadings();

const levels = (tree) => [...renderToStaticMarkup(tree).matchAll(/<h(\d)/g)].map(([, level]) => +level);
const nest = (depth, inside) => (depth ? h(Section, null, nest(depth - 1, inside)) : inside);

test("the base starts at 0, so a heading in the first section is an h1", () => {
  assert.deepEqual(levels(nest(1, h(Heading))), [1]);
});

test("each section inside another one adds 1", () => {
  assert.deepEqual(levels(h(Section, null, h(Heading), h(Section, null, h(Heading), h(Section, null, h(Heading))), h(Section, null, h(Heading)))), [1, 2, 3, 2]);
});

test("the level of a heading is added to the base, and it is 1 when nobody gives one", () => {
  assert.deepEqual([1, 2, 3].map((level) => levels(nest(2, h(Heading, { level })))[0]), [2, 3, 4]);
  assert.deepEqual(levels(nest(2, h(Heading))), [2]);
});

test("with no section around, the base is 0", () => {
  assert.deepEqual(levels(h(Heading)), [1]);
  assert.deepEqual(levels(h(Heading, { level: 3 })), [3]);
});

test("a number sets the base, and the sections inside count on from it", () => {
  assert.deepEqual(levels(nest(3, h(Section, { base: 1 }, h(Heading), h(Section, null, h(Heading))))), [2, 3]);
  assert.deepEqual(levels(nest(3, h(Section, { base: 0 }, h(Heading)))), [1]);
});

test("base alone starts again at 0", () => {
  assert.deepEqual(levels(nest(3, h(Section, { base: true }, h(Heading), h(Section, null, h(Heading))))), [1, 2]);
});

test("base={false} is the same as no base", () => {
  assert.deepEqual(levels(nest(2, h(Section, { base: false }, h(Heading)))), [3]);
});

test("H1 to H6 are headings with their level filled in", () => {
  const all = [H1, H2, H3, H4, H5, H6].map((Alias) => h(Alias, { key: Alias.name }));
  assert.deepEqual(levels(h("div", null, all)), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(levels(nest(2, h(H2))), [3]);
});

test("level 7 and everything deeper is an h6", () => {
  assert.deepEqual(levels(nest(7, h(Heading))), [6]);
  assert.deepEqual(levels(nest(3, h(H6))), [6]);
});

test("a section and a heading pass on what they are given, and base and level do not reach the page", () => {
  assert.equal(renderToStaticMarkup(h(Section, { id: "a", base: 2 }, h(Heading, { className: "b", level: 2 }, "Kitchen"))), '<section id="a"><h4 class="b">Kitchen</h4></section>');
});
