import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { codeInk } from "../src/site/code-ink.ts";
import { colorOf, contrast, sceneOf } from "../src/site/ink.ts";

const THEME = "github-light-high-contrast", read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const { bundledThemes } = await import(pathToFileURL(createRequire(createRequire(import.meta.url).resolve("astro/package.json")).resolve("shiki")).href);
const { default: theme } = await bundledThemes[THEME]();
const IN_NO_CODE_OF_OURS = ["carriage-return", "markup.ignored", "markup.untracked"];
const COLORS = [...new Set(theme.tokenColors.filter(({ scope }) => ![scope].flat().some((name) => IN_NO_CODE_OF_OURS.includes(name))).map(({ settings }) => settings.foreground?.toLowerCase()).filter(Boolean))];

const DARKEST_THREAD_MEASURED_ON_PAGE = 0.915;
const tokens = read("src/styles/thejase/tokens.css"), light = colorOf(tokens.match(/--thejase-light-color: (#[0-9a-f]{6});/)[1]);
const LINEN = sceneOf(tokens).darkest.map((part, at) => part * light[at] * DARKEST_THREAD_MEASURED_ON_PAGE);
const painted = (color, { span } = codeInk) => { const node = { properties: { style: `color:${color}` } }; span(node); return node.properties.style.slice(6); };
const weak = (colors, ink) => colors.filter((color) => contrast(colorOf(painted(color, ink)), LINEN) < 4.5);

test("each color of code has 4.5 to 1 on the linen of the day", () => {
  assert.ok(COLORS.length > 5, `the theme has ${COLORS.length} colors`);
  assert.deepEqual(weak(COLORS), []);
});
test("every piece of code on the site takes these colors", () => {
  for (const file of ["src/components/Lesson.astro", "src/components/design-system/CodeSample.astro", "src/dev/raised-button/Lesson.astro", "src/pages/labs/[thing].astro"])
    for (const [code] of read(file).matchAll(/<Code [^>]*>/g)) assert.match(code, /transformers=\{\[codeInk\b/, file);
});
test("red: a color that is too light, and the theme as it comes", () => {
  assert.deepEqual(weak(["#7a8490"]), ["#7a8490"]);
  assert.ok(weak(COLORS, { span() {} }).includes("#59636e"));
});
