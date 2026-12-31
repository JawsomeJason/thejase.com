/**
 * The window of an exhibit is the browser window of its site, as docs/adr/0009 decides: a rule for a width is a container query,
 * and nothing makes the site larger or smaller to fit.
 * Run: node scripts/check-windows.mjs
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readSources } from "./read-css.mjs";

const EXHIBIT = /^src\/exhibits\//;
const COMMENTS = /\/\*[\s\S]*?\*\//g;
const blank = (text) => text.replace(/[^\n]/g, " ");
const WIDTH_OF_THE_BROWSER = /@media[^{;]*\b(?:width|inline-size)\b[^{;]*/g;
const ZOOM = /(?<![\w-])zoom\s*:(?!\s*(?:1|normal)\s*(?:[;}]|$))[^;}]+/g;
const SCALE = /(?<![\w-])(?:scale\s*:(?!\s*(?:1|none)\s*(?:[;}]|$))[^;}]+|transform\s*:[^;}]*\bscale(?:X|Y|3d)?\([^;}]*)/g;
const FITS_THE_WINDOW = /\dcq(?:w|h|i|b|min|max)\b/;
const CONTENT = /(?:^|[\s,>])(?::host(?:\([^)]*\))?|\.(?:page|site|view|app|screen))\s*$/;

/** Exhibits from before the decision. */
export const BEFORE = new Set([
  "src/exhibits/diy-network/mvp/pages/view.css",
  "src/exhibits/food-network/watch/sheet.css",
  "src/exhibits/great-american-country/tours/sheet.css",
  "src/exhibits/hgtv/mvp/pages/view.css",
  "src/exhibits/pagerduty/invite/sheet.css",
  "src/exhibits/pagerduty/schedule/screens/frame.css",
  "src/exhibits/travel-channel/map/screens/window.css",
]);

const selectorAt = (css, index) => {
  const open = css.lastIndexOf("{", index);
  return css.slice(Math.max(css.lastIndexOf("}", open), css.lastIndexOf(";", open), css.lastIndexOf("{", open - 1)) + 1, open).trim();
};

export function windowProblems(files, before = BEFORE) {
  const problems = [], failing = new Set();
  for (const [file, text] of Object.entries(files)) {
    if (!EXHIBIT.test(file)) continue;
    const css = text.replace(COMMENTS, blank);
    const find = (pattern, why, counts = () => true) => {
      for (const match of css.matchAll(pattern)) {
        if (!counts(match)) continue;
        failing.add(file);
        if (!before.has(file)) problems.push(`${file}:${css.slice(0, match.index).split("\n").length}: "${match[0].trim().slice(0, 60)}" ${why}`);
      }
    };
    find(WIDTH_OF_THE_BROWSER, "asks for the width of the visitor's browser. Write @container site with the same number, because the window of the exhibit is the browser of its site");
    find(ZOOM, "changes the size of the site. Let its own rules for a narrow window apply");
    find(SCALE, "changes the size of the site. Let its own rules for a narrow window apply", (match) => FITS_THE_WINDOW.test(match[0]) || selectorAt(css, match.index).split(",").some((one) => CONTENT.test(one)));
  }
  for (const file of before) if (file in files && !failing.has(file)) problems.push(`${file} keeps the rule for windows now. Take it out of BEFORE in scripts/check-windows.mjs`);
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = windowProblems(readSources(path.join(import.meta.dirname, "..")));
  console.log(problems.join("\n") || "windows: ok");
  process.exitCode = problems.length ? 1 : 0;
}
