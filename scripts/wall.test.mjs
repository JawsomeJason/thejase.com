import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PHONE_ROWS, PLACES, TILE_NAMES, bitesOf, standsOn } from "../src/wall/places.ts";
import { wallShapes } from "../src/wall/shapes.ts";
import { cornerMove, leanFor } from "../src/scripts/lean.js";
import { entryPoint, nearestSide } from "../src/scripts/sides.js";

test("a tile gives up the corner that a smaller neighbor stands in", () => {
  assert.deepEqual(bitesOf("kickstarter"), { bl: { columns: 1, rows: 1 } });
  assert.deepEqual(bitesOf("yours"), { tl: { columns: 3, rows: 1 } });
  assert.deepEqual(bitesOf("nerdwallet"), {});
});

test("of two equal tiles the later one stands in the corner of the other", () => {
  assert.deepEqual(bitesOf("food-network"), { br: { columns: 1, rows: 1 } });
  assert.deepEqual(bitesOf("hgtv"), {});
  assert.ok(standsOn("hgtv", "food-network") && !standsOn("food-network", "hgtv"));
});

test("the Tab key goes through the tiles as somebody reads them: down the wall, and in each row to the right", () => {
  const starts = TILE_NAMES.map((name) => PLACES[name].row * 100 + PLACES[name].column);
  assert.deepEqual(starts, starts.toSorted((a, b) => a - b));
});

test("a phone shows every tile, in one row or in two that follow each other", () => {
  for (const name of TILE_NAMES) {
    const rows = PHONE_ROWS.flatMap(([, tiles], at) => (tiles.includes(name) ? [at] : []));
    assert.ok(rows.length === 1 || (rows.length === 2 && rows[1] === rows[0] + 1), name);
  }
});

test("two tiles share a place only at a corner of the larger one", () => {
  const cells = new Map();
  for (const name of TILE_NAMES) {
    const { row, column, wide, high } = PLACES[name];
    for (let r = row; r < row + high; r++) for (let c = column; c < column + wide; c++) cells.set(`${r}/${c}`, [...(cells.get(`${r}/${c}`) ?? []), name]);
  }
  for (const [cell, names] of cells) assert.ok(names.length < 3, `${cell} holds ${names}`);
  const bites = TILE_NAMES.flatMap((name) => Object.values(bitesOf(name))).reduce((sum, { columns, rows }) => sum + columns * rows, 0);
  assert.equal([...cells.values()].filter((names) => names.length === 2).length, bites);
});

test("every tile gets its place, on a wide window and on a phone", () => {
  const [wide, phone] = wallShapes().split("@media (max-width:760px)");
  for (const name of TILE_NAMES) {
    const who = name === "yours" ? ".tile.yours{" : `.tile[data-brand=${name}]{`;
    assert.ok(wide.includes(`${who}grid-area:${PLACES[name].row}/${PLACES[name].column}/`), name);
    assert.ok(phone.includes(`${who}grid-area:`), name);
  }
  assert.doesNotMatch(wide + phone, /NaN|undefined/);
});

test("no corner of a leaning tile moves further than 5px at depth 1, whatever its size", () => {
  for (const [width, height] of [[230, 176], [350, 370], [710, 80], [840, 272], [1080, 272], [1240, 430]]) {
    const box = { width, height };
    assert.ok(cornerMove(box, leanFor(box, 1200, 1), 1200) <= 5.001);
  }
});

test("the picture comes from the side where the pointer crossed the edge, or from the nearest one that works", () => {
  const box = { left: 100, right: 700, top: 100, bottom: 300 };
  assert.deepEqual(entryPoint(box, [0, 200], [600, 200]), [100, 200]);
  assert.equal(nearestSide(box, entryPoint(box, [0, 200], [600, 200]), ["right", "left"]), "left");
  assert.equal(nearestSide(box, [180, 100], ["right", "top"]), "top");
});

test("no part of the wall has a rule for one company", () => {
  const parts = ["src/components/wall/Tile.astro", "src/wall/shapes.ts", "src/wall/contour.ts"].map((file) => [file, readFileSync(new URL(`../${file}`, import.meta.url), "utf8")]);
  for (const [file, code] of parts) for (const name of TILE_NAMES.filter((name) => name !== "yours")) assert.ok(!code.includes(name), `${file} names ${name}. Give its place a property in src/wall/places.ts`);
});
