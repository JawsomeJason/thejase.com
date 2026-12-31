/**
 * Every selector of the CSS, counted by what it names: a thing, a look or a state.
 * Run: node scripts/css-inventory.mjs [--list]
 *
 * A look wins over a state, and a state over a thing: `.formed:hover` counts as a look.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readCss, readSources } from "./read-css.mjs";

export const ASPECTS = ["formed", "foiled", "tiled", "parallax", "hologram", "cut"];
const LOOKS = /^(?:is-)?(?:big|small|large|wide|narrow|tall|short|round|square|bold|thin|thick|italic|dark|light|bright|pale|soft|flat|low|high|left|right|top|bottom|center|centered|padded|framed|branded|tint|paint|over|cover|twice|red|green|blue|orange|yellow|purple|pink|gr[ae]y|white|black|raised|swollen|sunken|embossed|debossed|neumorphic|lit|unlit|outline|outlined|solid|filled|ghost|plain|loud|shiny)$/;
const NOT_A_LOOK = new Set(["formed-shade", "hologram-line", "hologram-word"]);

const STATE = /:(?:hover|active|focus(?:-visible|-within)?|checked|disabled|enabled|open|popover-open|target|invalid|user-invalid|user-valid|valid|empty|placeholder-shown|fullscreen|playing|paused|muted|visited|autofill|indeterminate|modal)(?![\w-])|\[(?:aria-[\w-]+|open|hidden|inert|disabled|data-(?:open|state|lamp|now|step))(?=[\]=~|^$*])|\.(?:is|has)-[\w-]+/;

export const looksOf = (selector) =>
  [...selector.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map(([, name]) => name)
    .filter((name) => !NOT_A_LOOK.has(name) && (LOOKS.test(name) || ASPECTS.some((aspect) => name === aspect || name.startsWith(`${aspect}-`))));

export const kindOf = (selector) => (looksOf(selector).length ? "look" : STATE.test(selector) ? "state" : "thing");

export function selectorsIn(prelude) {
  let depth = 0;
  const list = [""];
  for (const sign of prelude) {
    if (sign === "(" || sign === "[") depth++;
    if (sign === ")" || sign === "]") depth--;
    if (sign === "," && !depth) list.push("");
    else list[list.length - 1] += sign;
  }
  return list.map((one) => one.trim()).filter(Boolean);
}

export function cssWithItsLines(file, text) {
  if (file.endsWith(".css")) return text;
  if (!/\.(?:astro|html|mdx)$/.test(file)) return "";
  let at = 0, css = "";
  for (const { 0: whole, 1: inside, index } of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
    const from = index + whole.indexOf(">") + 1;
    css += text.slice(at, from).replace(/[^\n]/g, " ") + inside;
    at = from + inside.length;
  }
  return css;
}

const NOT_SELECTORS = /^(?:@|from$|to$|[\d.]+%)/;

export function inventory(files) {
  return Object.entries(files).flatMap(([file, text]) =>
    readCss(cssWithItsLines(file, text)).blocks
      .filter(({ prelude, within }) => prelude && !NOT_SELECTORS.test(prelude) && !within.some((one) => /^@(?:-webkit-)?keyframes/.test(one)))
      .flatMap(({ prelude, line }) => selectorsIn(prelude).map((selector) => ({ file, line, selector, kind: kindOf(selector), looks: looksOf(selector) }))));
}

const partOf = (file) => (file.startsWith("src/exhibits/") ? "exhibits" : /^src\/styles\/(?:materials|aspects)\//.test(file) ? "aspect files" : "site");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = inventory(readSources(path.join(import.meta.dirname, "..")));
  const table = {};
  for (const { file, kind } of all) for (const part of [partOf(file), "all"]) {
    table[part] ??= { files: new Set(), selectors: 0, thing: 0, look: 0, state: 0 };
    table[part].files.add(file);
    table[part].selectors++;
    table[part][kind]++;
  }
  console.table(Object.fromEntries(["aspect files", "site", "exhibits", "all"].map((part) => [part, { ...table[part], files: table[part].files.size }])));
  const classes = {};
  for (const { file, looks } of all) for (const name of new Set(looks)) {
    const one = ((classes[partOf(file) === "exhibits" ? "exhibits" : "the site and the aspects"] ??= {})[name] ??= { selectors: 0, files: new Set() });
    one.selectors++;
    one.files.add(file);
  }
  for (const [part, names] of Object.entries(classes)) {
    console.log(`\nClasses that name a look, ${part}: ${Object.keys(names).length}`);
    console.log(Object.entries(names).sort((a, b) => b[1].selectors - a[1].selectors).map(([name, { selectors, files }]) => `${name} ${selectors} in ${files.size}`).join(", "));
  }
  if (process.argv.includes("--list")) for (const { file, line, selector, kind } of all) console.log(`${kind}\t${file}:${line}\t${selector.replace(/\s+/g, " ")}`);
}
