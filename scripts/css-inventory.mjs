/**
 * Every selector of the CSS, counted by what it names: a thing, a look or a state.
 * Run: node scripts/css-inventory.mjs [--list]
 *
 * A look wins over a state, and a state over a thing: `.formed:hover` counts as a look.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readCss, readSources } from "./read-css.mjs";

export const ASPECTS = ["formed", "foiled", "tiled", "parallax", "hologram", "cut", "casts", "tint", "foil", "shine"];
const LOOKS = /^(?:is-)?(?:big|small|large|wide|narrow|tall|short|round|square|bold|thin|thick|italic|dark|light|bright|pale|soft|flat|low|high|left|right|top|bottom|center|centered|padded|framed|branded|tint|paint|over|cover|twice|red|green|blue|orange|yellow|purple|pink|gr[ae]y|white|black|raised|swollen|sunken|embossed|debossed|neumorphic|lit|unlit|outline|outlined|solid|filled|ghost|plain|loud|shiny)$/;
const FOIL_CARD = { why: "The small thing is called Foil card, and this is a part of it.", in: ["src/small-things/code/foil.html", "src/components/table/Table.astro", "src/pages/labs/[thing].astro"] };
/** The classes that keep the word of a look, each with its reason and the files that may have it. The record 0025 has the same list. */
export const KEPT = {
  "foil-sheet": { why: "A sheet of foil is the thing that the Materials page shows.", in: ["src/styles/materials/foiled.css", "src/pages/design-system/materials.astro"] },
  shine: { why: "It is the layer of foil on the ground of a tile. It needs both ::before and ::after, and a mask that ends it along the outline, and a flag draws on one of them.", in: ["src/styles/materials/foiled.css", "src/styles/materials/tiled.css", "src/components/wall/Ground.astro"] },
  "foil-card": FOIL_CARD, "foil-kind": FOIL_CARD, "foil-colors": FOIL_CARD,
  "hologram-line": { why: "The small thing is called Black hologram, and this is the line it stands on.", in: ["src/small-things/code/hologram.html", "src/components/table/Table.astro"] },
};

const STATE = /:(?:hover|active|focus(?:-visible|-within)?|checked|disabled|enabled|open|popover-open|target|invalid|user-invalid|user-valid|valid|empty|placeholder-shown|fullscreen|playing|paused|muted|visited|autofill|indeterminate|modal)(?![\w-])|\[(?:aria-[\w-]+|open|hidden|inert|disabled|data-(?:open|state|lamp|now|step))(?=[\]=~|^$*])|\.(?:is|has)-[\w-]+/;

export const looksOf = (selector, file) =>
  [...selector.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map(([, name]) => name)
    .filter((name) => !KEPT[name]?.in.includes(file) && (LOOKS.test(name) || name.split("-").some((word) => ASPECTS.includes(word))));

export const kindOf = (selector, file) => (looksOf(selector, file).length ? "look" : STATE.test(selector) ? "state" : "thing");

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
      .flatMap(({ prelude, line }) => selectorsIn(prelude).map((selector) => ({ file, line, selector, kind: kindOf(selector, file), looks: looksOf(selector, file) }))));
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
