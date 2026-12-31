import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { designTokens, FILES, listOf, readFiles } from "./design-tokens.mjs";

const ROOT = path.join(import.meta.dirname, "..");
const css = readFiles(ROOT);
const made = designTokens(css);

function lost(tokens, files) {
  const text = [files.tokens, files.contract].join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  const inCss = new Set([...text.matchAll(/(?:^|[;{}\s]|@property )(--thejase-[\w-]+)(?=\s*[:{])/g)].map(([, name]) => name));
  const inFile = new Set([...listOf(tokens).map(({ name }) => name), ...Object.keys(tokens.$extensions["com.thejase"].notInFormat)]);
  return [...inCss].filter((name) => !inFile.has(name));
}

test("every property of the CSS is a token, or stands in the list of what has no place in the format", () => {
  assert.deepEqual(lost(made, css), []);
  const without = structuredClone(made);
  delete without.color.hint;
  assert.deepEqual(lost(without, css), ["--thejase-color-hint"], "a missing token is not found");
});

test("a change in the CSS changes the token, and a new one arrives by itself", () => {
  const changed = designTokens({ ...css, tokens: css.tokens.replace("--thejase-color-hint: #0b63e5;", "--thejase-color-hint: #ff0000; --thejase-color-new: #00ff00;") });
  assert.equal(changed.color.hint.$value.hex, "#ff0000");
  assert.equal(changed.color.new.$value.hex, "#00ff00");
  const lower = designTokens({ ...css, contract: css.contract.replace("initial-value: 330deg", "initial-value: 0deg") });
  const aside = ({ shadow }) => Math.abs(shadow.embossed.$value.reduce((sum, { offsetX }) => sum + offsetX.value, 0));
  assert.ok(aside(designTokens(css)) > 0.3);
  assert.ok(aside(lower) < 0.001, "the shade does not follow the light");
});

test("a value that the format cannot hold stops the build until somebody decides", () => {
  assert.throws(() => designTokens({ ...css, contract: `${css.contract}\n@property --thejase-new { syntax: "one | other"; inherits: false; initial-value: one }` }), /--thejase-new/);
  assert.throws(() => designTokens({ ...css, relief: css.relief.replaceAll("::before", "::after") }), new RegExp(FILES.relief));
});

test("a page of another site may read the file, and only this file", () => {
  const { headers } = JSON.parse(readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
  const sentWith = (address) => headers.filter(({ source }) => new URLPattern({ pathname: source }).test({ pathname: address })).flatMap(({ headers }) => headers.map(({ key, value }) => `${key}: ${value}`));
  assert.deepEqual(sentWith("/design-system/tokens.json"), ["Access-Control-Allow-Origin: *", "Content-Type: application/json; charset=utf-8"]);
  assert.deepEqual(sentWith("/design-system/tokens/"), []);
});
