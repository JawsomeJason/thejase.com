import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { designMd, designMdProblems, FILE, linkProblems, templateNow, tokensNow } from "./design-md.mjs";
import { designTokens, inPx, readFiles, resolve } from "./design-tokens.mjs";

const ROOT = path.join(import.meta.dirname, "..");
const file = readFileSync(path.join(ROOT, FILE), "utf8");
const tokens = tokensNow();
const tool = (...args) => JSON.parse(execFileSync(process.execPath, ["node_modules/@google/design.md/dist/index.js", ...args], { cwd: ROOT, encoding: "utf8" }));

test("DESIGN.md is what the tokens and its template make", () => assert.deepEqual(designMdProblems(file, designMd(tokens, templateNow())), []));

test("a change of a token, and a change by hand, are found and the message has the command", () => {
  const css = readFiles(ROOT);
  const later = designTokens({ ...css, tokens: css.tokens.replace("#0b63e5", "#0b63e4") });
  assert.match(designMdProblems(file, designMd(later, templateNow()))[0], /hint: "#0b63e5".*#0b63e4.*pnpm design:md/);
  assert.match(designMdProblems(file.replace("height: 48px", "height: 40px"), file)[0], /40px/);
  assert.throws(() => designTokens({ ...css, tokens: css.tokens.replace("--thejase-color-background: #f7e3ca", "--thejase-color-background: #eee") }), /PAPER/);
});

test("every link of DESIGN.md works outside of the repository", () => {
  assert.deepEqual(linkProblems(file), []);
  for (const dead of ["[a](src/a.css)", "[a](/design-system/)", "[a](../a.md)", "[a]: ./a.md", "`@src/a.css`", '<a href="a.html">a</a>', "[a](https://github.com/JawsomeJason/thejase.com/blob/master/src/gone.css)"])
    assert.equal(linkProblems(`${file}\n${dead}\n`).length, 1, dead);
  assert.deepEqual(linkProblems("[a](https://thejase.com/) and [b](#colors)\n\n```css\n[a](b.css)\n```\n"), []);
});

test("the tool of the format reads the same colors, spaces, corners and text sizes as the tokens file", () => {
  const read = tool("export", "--format", "dtcg", FILE);
  const same = (found, wanted, name) => assert.ok(Math.abs(found - wanted) < 0.002, `${name}: ${found}, and the tokens say ${wanted}`);
  for (const key of Object.keys(tokens.color)) resolve(tokens, tokens.color[key].$value).components.forEach((part, at) => same(read.color[key].$value.components[at], part, `color ${key}`));
  for (const [group, theirs] of [["spacing", "spacing"], ["radius", "rounded"]]) for (const key of Object.keys(tokens[group])) same(inPx(read[theirs][key].$value), inPx(resolve(tokens, tokens[group][key].$value)), `${group} ${key}`);
  for (const [key, { $type, $value }] of Object.entries(tokens.font)) if ($type === "typography") same(inPx(read.typography[key].$value.fontSize), inPx(resolve(tokens, $value).fontSize), `font ${key}`);
});

test("the lint of the format finds only the colors that no component of the file uses", () => {
  const { findings } = tool("lint", FILE);
  assert.deepEqual(findings.filter(({ severity }) => severity !== "info").map(({ rule, path: at }) => `${rule} ${at}`), ["text-muted", "border", "hint", "hint-edge"].map((color) => `orphaned-tokens colors.${color}`));
});
