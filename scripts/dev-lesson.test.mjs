import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { devServer } from "./dev-server.mjs";

const read = (file) => readFileSync(new URL(`../src/dev/raised-button/${file}`, import.meta.url), "utf8");
const LESSON = read("lesson.md"), BUTTON = read("button.html");

test("the development server shows the lesson of lesson.md at the address of the public one", async () => {
  const answer = await fetch(`${await devServer()}/labs/raised-button/`), page = await answer.text();
  assert.equal(answer.status, 200);
  const titles = [...LESSON.matchAll(/^## (.*)$/gm)].map(([, title], i) => `<h2>${i + 1}. ${title}</h2>`);
  assert.equal(titles.length, 8);
  assert.deepEqual(titles.filter((title) => !page.includes(title)), []);
});

const number = (pattern) => Number(BUTTON.match(pattern)?.[1] ?? assert.fail(`button.html has no ${pattern}`));
const height = number(/--elevation: ([\d.]+);/), press = number(/--press: ([\d.]+);/), steepest = number(/--_slant: min\(([\d.]+),/);
const PARTS = [...BUTTON.matchAll(/^ {2}@layer (\w+) \{/gm)].map(([, name]) => name), step = (part) => PARTS.indexOf(part) + 1;
const WCAG_WORDS = 4.5, WCAG_SHAPES = 3, FRAME_MS = [26, 446], FITTED_ON = 32;
const TRUE = {
  paper: [step("press")],
  light: [0, 90, 1, steepest, number(/comes at ([\d.]+) degrees/), number(/--light-rise: ([\d.]+);/), ...FRAME_MS, Math.round(number(/--_cast: calc\(-([\d.]+)px/) * steepest), height],
  dome: [step("light"), FITTED_ON, number(/min-block-size: ([\d.]+)px/)],
  press: [0, 1, press, height, -height * press, step("words")],
  words: [WCAG_WORDS, 1, 0, 100 * number(/--_more: ([\d.]+);/), 0.1, 10],
  turn: [Math.abs(Number(read("lesson.ts").match(/const TURN = (-?\d+);/)[1]))],
  borders: [],
  limits: [WCAG_SHAPES, 1],
};
const falseNumbers = (lesson) => lesson.split(/^## /m).slice(1).flatMap((text, i) => {
  const known = Object.values(TRUE)[i].map((one) => one.toFixed(2));
  return [...text.matchAll(/(?<![\w.])-?\d+(?:\.\d+)?/g)].filter(([one]) => !known.includes(Number(one).toFixed(2))).map(([one]) => `step ${i + 1} says ${one}, and nothing in the button or in this test has that number`);
});

test("each number in the text is a number of the button, or one that was measured", () => {
  assert.deepEqual(Object.keys(TRUE), [...PARTS, "limits"]);
  assert.deepEqual(falseNumbers(LESSON), []);
});
test("red: a number that the button does not have", () => {
  assert.match(falseNumbers(LESSON.replace("44 px high", "46 px high"))[0], /^step 3 says 46/);
});
