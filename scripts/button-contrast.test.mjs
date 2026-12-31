import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fillIn, solve } from "./css-value.mjs";

const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8");
const BRANDS = [...read("site/brands.ts").matchAll(/^ {2}"?([\w-]+)"?: \{ color: "(#\w+)", onColor: "(#\w+)".*?(?:paperShare: ([\d.]+))? \},$/gm)].map(([, company, color, onColor, share]) => ({ company, color, onColor, share }));
const tokens = Object.fromEntries([...read("styles/thejase/tokens.css").matchAll(/^ {4}(--thejase-[\w-]+): ([^;]+);/gm)].map(([, name, value]) => [name, value]));
const primary = /&\[data-variant="primary"\] \{[^}]*--thejase-surface: ([^}]+?) \}/.exec(read("components/Button.astro"))[1];
const light = ({ rgb }) => rgb.map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)).reduce((sum, part, at) => sum + part * [0.2126, 0.7152, 0.0722][at], 0);
const contrast = (one, other) => { const [low, high] = [light(one), light(other)].sort((a, b) => a - b); return (high + 0.05) / (low + 0.05); };
const contrastAt = (ground, ink, share = tokens["--thejase-paper-share"]) => contrast(solve(ground), solve(fillIn(primary, { ...tokens, "--_ink": ink, "--_ground": ground, "--thejase-paper-share": String(share) })));

/* A browser with contrast-color() takes black or white in place of the color in brands.ts. */
const bestOf = (color) => ["#000", "#fff"].sort((a, b) => contrast(solve(b), solve(color)) - contrast(solve(a), solve(color)))[0];
const GROUNDS = [["the paper", tokens["--thejase-color-background"], tokens["--thejase-color-text"]], ["a white page", "#fff", tokens["--thejase-color-text"]],
  ...BRANDS.flatMap(({ company, color, onColor, share }) => [[company, color, onColor, share], [`${company} with contrast-color()`, color, bestOf(color), share]])];

test("the words of a primary button have a contrast of 4.5 to 1 on every ground", () => {
  const weak = GROUNDS.filter(([, ground, ink, share]) => contrastAt(ground, ink, share) < 4.5).map(([name, ground, ink, share]) => {
    let most = 0;
    while (contrastAt(ground, ink, most + 0.01) >= 4.5) most += 0.01;
    return `${name}: ${contrastAt(ground, ink, share).toFixed(2)} to 1. Give it paperShare: ${most.toFixed(2)} in src/site/brands.ts`;
  });
  assert.equal(BRANDS.length, read("site/brands.ts").match(/onColor: "/g).length);
  assert.deepEqual(weak, []);
});
