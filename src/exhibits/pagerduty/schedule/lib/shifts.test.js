import assert from "node:assert/strict";
import { test } from "node:test";
import { DAY, HOUR, finalOf, shiftsOf } from "./shifts.js";

const day = (month, date, hour = 0) => Date.UTC(2015, month - 1, date, hour);
const weekly = { type: "weekly", start: day(7, 1), handoff: { weekday: 3, time: 0 }, people: ["Mira", "Jonas", "Priya"] };
const said = (shifts) => shifts.map(({ person, from, to }) => [person, from, to]);

test("weekly: one person a week, in the order of the list", () => {
  assert.deepEqual(said(shiftsOf(weekly, day(7, 1), day(7, 18))), [
    ["Mira", day(7, 1), day(7, 8)],
    ["Jonas", day(7, 8), day(7, 15)],
    ["Priya", day(7, 15), day(7, 22)],
  ]);
});

test("daily: the order comes round again", () => {
  const names = shiftsOf({ ...weekly, type: "daily" }, day(7, 1), day(7, 6)).map(({ person }) => person);
  assert.deepEqual(names, ["Mira", "Jonas", "Priya", "Mira", "Jonas"]);
});

test("one person is on call without a break", () => {
  assert.deepEqual(said(shiftsOf({ ...weekly, people: ["Mira"] }, day(7, 1), day(7, 30))), [["Mira", day(7, 1), Infinity]]);
});

test("a start in the middle of a week: the first turn ends at the first handoff", () => {
  const layer = { ...weekly, handoff: { weekday: 1, time: 9 * HOUR } };
  assert.deepEqual(said(shiftsOf(layer, day(6, 28), day(7, 14))), [
    ["Mira", day(7, 1), day(7, 6, 9)],
    ["Jonas", day(7, 6, 9), day(7, 13, 9)],
    ["Priya", day(7, 13, 9), day(7, 20, 9)],
  ]);
});

test("a month's end does not break the turn", () => {
  assert.deepEqual(said(shiftsOf(weekly, day(7, 29), day(8, 6))), [
    ["Jonas", day(7, 29), day(8, 5)],
    ["Priya", day(8, 5), day(8, 12)],
  ]);
});

test("custom: a shift of eight hours", () => {
  const layer = { ...weekly, type: "custom", every: 8, unit: "hours" };
  assert.deepEqual(
    shiftsOf(layer, day(7, 2), day(7, 3)).map(({ person }) => person),
    ["Mira", "Jonas", "Priya"],
  );
});

test("the lowest layer wins, and the one above returns after it", () => {
  const above = shiftsOf({ ...weekly, people: ["Mira"] }, day(7, 1), day(7, 5));
  const below = [{ person: "Tom", from: day(7, 2), to: day(7, 2) + DAY }];
  assert.deepEqual(said(finalOf([above, below])), [
    ["Mira", day(7, 1), day(7, 2)],
    ["Tom", day(7, 2), day(7, 3)],
    ["Mira", day(7, 3), Infinity],
  ]);
});

test("a layer that has been replaced ends there, and the next one goes on", () => {
  const before = shiftsOf({ ...weekly, until: day(7, 10) }, day(7, 1), day(7, 20));
  const after = shiftsOf({ ...weekly, since: day(7, 10), people: ["Tom", "Mira", "Priya"] }, day(7, 1), day(7, 20));
  assert.deepEqual(said([...before, ...after]), [
    ["Mira", day(7, 1), day(7, 8)],
    ["Jonas", day(7, 8), day(7, 10)],
    ["Mira", day(7, 10), day(7, 15)],
    ["Priya", day(7, 15), day(7, 22)],
  ]);
});
