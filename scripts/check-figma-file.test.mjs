import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { check, FILE, figmaFileProblems, madeFrom, planNow } from "./check-figma-file.mjs";
import { designTokens, readFiles } from "./design-tokens.mjs";
import { figmaPlan } from "./figma-file/plan.mjs";

const ROOT = path.join(import.meta.dirname, "..");
const file = readFileSync(path.join(ROOT, FILE));
const now = madeFrom();
const problemsWith = (given) => figmaFileProblems({ plan: planNow(), file, record: now, now, ...given });
const planAfter = (edit) => { const css = readFiles(ROOT); return figmaPlan(designTokens({ ...css, tokens: edit(css.tokens) })); };

test("the Figma file for the visitors holds the tokens of this commit", async () => assert.deepEqual(await check(), []));

test("a file that is older than the CSS is found, and the message has the command", async () => {
  const oneIn = async (edit, name) => {
    const problems = await problemsWith({ plan: planAfter(edit) });
    assert.ok(problems.some((problem) => problem.startsWith(name)), `${name} is not named: ${problems}`);
    assert.match(problems[0], /pnpm figma:file/);
  };
  await oneIn((css) => css.replace("#0b63e5", "#0b63e4"), "color/hint");
  await oneIn((css) => css.replace("--thejase-spacing-md: 1rem", "--thejase-spacing-md: 1.1rem"), "spacing/md");
  await oneIn((css) => css.replace("--thejase-color-hint:", "--thejase-color-new: #00ff00; --thejase-color-hint:"), "color/new");
  await oneIn((css) => css.replace("--thejase-color-hint-edge: #fff;", ""), "color/hint-edge");
  await oneIn((css) => css.replace("--thejase-leading-tight: 1.15", "--thejase-leading-tight: 1.2"), "text/title");
  await oneIn((css) => css.replace("--thejase-elevation-low: 3", "--thejase-elevation-low: 4"), "shadow/embossed");
});

test("a change in the drawing without a new file, and a format that nobody opened, are found", async () => {
  assert.match((await problemsWith({ now: { ...now, "draw.js": "other" } })).join(), /draw\.js changed/);
  assert.match((await problemsWith({ opened: "other" })).join(), /Drag it into Figma/);
});
