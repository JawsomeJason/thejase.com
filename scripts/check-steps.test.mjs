import assert from "node:assert/strict";
import { test } from "node:test";
import { stepProblems } from "./check-steps.mjs";

const TOKENS = "@layer tokens { :root { --thejase-text-sm: 0.875rem; --thejase-text-base: 1rem; --thejase-leading-tight: 1.15; --thejase-leading-normal: 1.5; --thejase-tracking-tight: -0.025em; --thejase-font-weight-medium: 500; --thejase-spacing-sm: 0.75rem; --thejase-spacing-md: 1rem; --thejase-radius-md: 8px; --thejase-line-thin: 1px; --thejase-duration-fast: 0.15s; --thejase-ease-glide: cubic-bezier(0.3, 0, 0.2, 1) } }";
const check = (rule) => stepProblems({ "src/styles/thejase/tokens.css": TOKENS, "src/components/Card.astro": `<p />\n<style is:global>\n@layer components { .card { ${rule} } }\n</style>` }).join("\n");

for (const [name, rule, reason] of [
  ["a size of its own", "font-size: 0.9375rem;", /Card\.astro:3: font-size has the raw value 0\.9375rem\. The nearest step is --thejase-text-(?:sm|base)/],
  ["a distance", "padding: 10px var(--thejase-spacing-md);", /padding has the raw value 10px\. The nearest step is --thejase-spacing-sm/],
  ["a line height", "line-height: 1.06;", /raw value 1\.06\. The nearest step is --thejase-leading-tight/],
  ["a weight in font", "font: 500 var(--thejase-text-base) / 1.45 var(--thejase-font-sans);", /raw value 500[\s\S]*raw value 1\.45/],
  ["letter spacing", "letter-spacing: -0.03em;", /The nearest step is --thejase-tracking-tight/],
  ["a corner", "border-radius: 10px;", /border-radius has the raw value 10px/],
  ["the width of a line", "border: 1.5px solid;", /border has the raw value 1\.5px/],
  ["a duration", "transition: opacity 0.2s;", /transition has the raw value 0\.2s/],
  ["an easing", "transition: opacity var(--thejase-duration-fast) cubic-bezier(0.4, 0, 0.2, 1);", /cubic-bezier/],
  ["an exception without a reason", "padding: 1px; /* no-token: */", /no-token needs a reason/],
])
  test(`catches ${name}`, () => assert.match(check(rule), reason));

for (const [name, rule] of [
  ["a step", "padding: var(--thejase-spacing-sm); font-size: var(--thejase-text-sm); margin: 0 auto;"],
  ["a value that follows the window between two steps", "font-size: clamp(var(--thejase-text-sm), 2vw, var(--thejase-text-base));"],
  ["an exception with a reason", "padding: 1px; /* no-token: the width of the border */"],
  ["a corner that is calculated from the corner around it", "border-radius: max(0px, var(--thejase-radius-md) - var(--_gap));"],
  ["a round thing and a part of a movement", "border-radius: 50%; transition: opacity calc(0.5 * var(--thejase-duration-fast)) var(--thejase-ease-glide);"],
  ["a sheet for paper", "@media print { font-size: 9pt }"],
])
  test(`passes ${name}`, () => assert.equal(check(rule), ""));
