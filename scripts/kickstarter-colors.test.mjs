import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

/** Chosen, focused and open are black at Kickstarter. A blue may stand only here, each for its reason, and only in the files named. */
const ALLOWED = {
  "#b8a5ff": { files: ["shared/components/icon-sheet.js"], why: "part of a colored drawing" },
  "#1f1a8c": { files: ["shared/flow/confetti.js"], why: "one color of the confetti" },
  "#1a1f71": { files: ["shared/tokens/july-2025.css"], token: "--kickstarter-color-text-visa", usedIn: ["shared/components/payment.css"], why: "the color of Visa" },
  "#0b5f8a": { files: ["shared/tokens/july-2025.css"], token: "--kickstarter-color-surface-visitor-end", usedIn: ["shared/components/header.css"], why: "the picture of the visitor" },
  "#d4e0ff": { files: ["shared/tokens/july-2025.css"], token: "--kickstarter-color-surface-belief", usedIn: ["shared/screens/project.css"], why: "the ground of a text that is neither chosen nor focused" },
  "#e9e6ff": { files: ["shared/tokens/july-2025.css"], token: "--kickstarter-color-surface-belief-end", usedIn: ["shared/screens/project.css"], why: "the other end of the same ground" },
};
const LEAST_CHROMA = 0.03;

const NAMED = /(?<![\w-])(?:blue|navy|indigo|blueviolet|slateblue|darkslateblue|mediumslateblue|royalblue|cornflowerblue|dodgerblue|deepskyblue|steelblue|lightsteelblue|mediumblue|darkblue|midnightblue|rebeccapurple|lavender|aliceblue|ghostwhite|accentcolor|highlight|selecteditem|-webkit-focus-ring-color)(?![\w-])/gi;
/** The parts of a color in another notation. An angle or channels made of variables cannot be read, and are refused. */
const FUNCTION = /(?<![\w-])(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(([^)]*)\)/gi;
const HEX = /(?:#|%23)([\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])/gi;

const isBlue = ([red, green, blue]) => {
  const most = Math.max(red, green, blue);
  const chroma = most - Math.min(red, green, blue);
  if (chroma <= LEAST_CHROMA) return false;
  const sector = most === red ? ((green - blue) / chroma + 6) % 6 : most === green ? (blue - red) / chroma + 2 : (red - green) / chroma + 4;
  return sector * 60 >= 200 && sector * 60 <= 290;
};
const channelsOf = (digits) => [...(digits.length < 5 ? digits.replace(/./g, "$&$&") : digits).matchAll(/../g)].slice(0, 3).map(([two]) => parseInt(two, 16) / 255);

const blank = (words) => words.replace(/[^\n]/g, " ");
/** In forced colors a system color is the one that the visitor chose. */
const FORCED = /@media[^{]*forced-colors:\s*active[^{]*\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g;

export function bluesIn(text) {
  const css = text.replace(/\/\*[\s\S]*?\*\//g, blank).replace(FORCED, blank);
  const found = [...css.matchAll(HEX)].filter(([, digits]) => isBlue(channelsOf(digits))).map(({ 0: color, index }) => ({ color: color.replace("%23", "#").toLowerCase(), index }));
  for (const { 0: color, 1: kind, 2: parts, index } of css.matchAll(FUNCTION)) {
    const numbers = parts.split(/[\s,/]+/).filter(Boolean);
    const isGray = /^rgba?$/i.test(kind) && numbers.slice(0, 3).every((part) => /^[\d.]+%?$/.test(part)) && !isBlue(numbers.slice(0, 3).map((part) => parseFloat(part) / (part.endsWith("%") ? 100 : 255)));
    if (!isGray) found.push({ color, index });
  }
  return [...found, ...[...css.matchAll(NAMED)].map(({ 0: color, index }) => ({ color, index }))].map(({ color, index }) => ({ color, line: css.slice(0, index).split("\n").length }));
}

const root = path.join(import.meta.dirname, "../src/exhibits/kickstarter");
const files = readdirSync(root, { recursive: true }).map((file) => file.replaceAll("\\", "/")).filter((file) => file.endsWith(".css") || (file.endsWith(".js") && /#[\da-f]{3}/i.test(readFileSync(path.join(root, file), "utf8"))));
const textOf = (file) => readFileSync(path.join(root, file), "utf8");
/** A script speaks English, so only the colors in it count. */
const colorsOf = (file) => bluesIn(textOf(file)).filter(({ color }) => file.endsWith(".css") || color.startsWith("#"));

test("no part of Kickstarter has a blue line, ring or ground", () => {
  const wrong = files.flatMap((file) => colorsOf(file).filter(({ color }) => !ALLOWED[color]?.files.includes(file)).map(({ color, line }) => `src/exhibits/kickstarter/${file}:${line} has ${color}. Take a neutral color token, such as --kickstarter-color-border-focus.`));
  assert.deepEqual(wrong, []);
});

test("an allowed blue stays in its place", () => {
  const wrong = Object.values(ALLOWED).flatMap(({ token, usedIn, why }) =>
    token ? files.filter((file) => new RegExp(`var\\(${token}[,)\\s]`).test(textOf(file)) && !usedIn.includes(file)).map((file) => `${file} uses ${token}, which is only for this: ${why}.`) : []);
  assert.deepEqual(wrong, []);
});

test("the search finds a blue in each notation, and leaves gray, green and red alone", () => {
  for (const blue of ["#1c4ed8", "#4a90d940", "#eef", "url(\"%23282899\")", "rgb(74 144 217)", "hsl(220 80% 50%)", "oklch(60% 0.2 265)", "outline: 2px solid royalblue", "outline: 1px solid Highlight"]) assert.equal(bluesIn(blue).length, 1, blue);
  for (const other of ["#1a1a1a", "#05ce78", "#b3261e", "#f1f1ef", "rgb(0 0 0 / 0.2)", "/* #1c4ed8 */", "@media (forced-colors: active) { .on { outline: 2px solid Highlight } }", "--kickstarter-shadow-focus: 0 0 0 1px #1a1a1a"]) assert.deepEqual(bluesIn(other), [], other);
});
