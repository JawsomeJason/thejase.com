import assert from "node:assert/strict";
import { test } from "node:test";
import { HOUR } from "./shifts.js";
import { finalShiftsOf, nextShiftOf } from "./schedule.js";

const day = (date, hour = 0) => Date.UTC(2015, 6, date, hour);
const layer = { type: "daily", start: day(1), handoff: { weekday: 3, time: 0 }, people: ["Mira", "Jonas"] };
const schedule = { zone: "berlin", since: day(1), layers: [layer] };

test("another zone sees the same shifts by its own clock", () => {
  const [first] = finalShiftsOf(schedule, day(2), day(3), "pacific");
  assert.deepEqual(first, { person: "Jonas", from: day(2) - 9 * HOUR, to: day(3) - 9 * HOUR });
});

test("a change leaves the past as it was", () => {
  const changed = { ...schedule, since: day(3), layers: [{ ...layer, people: ["Tom"] }], past: [{ ...schedule, until: day(3) }] };
  assert.deepEqual(finalShiftsOf(changed, day(1), day(9)), [
    { person: "Mira", from: day(1), to: day(2) },
    { person: "Jonas", from: day(2), to: day(3) },
    { person: "Tom", from: day(3), to: Infinity },
  ]);
});

test("the next turn is one that has not begun", () => {
  assert.equal(nextShiftOf(schedule, "Mira", day(1, 5)).from, day(3));
  assert.equal(nextShiftOf(schedule, "Tom", day(1)), null);
});
