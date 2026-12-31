/**
 * CSS of the site that never does anything: a rule that always loses to a later layer, a class that no page and no script has, and keyframes that nothing plays.
 * Run: node scripts/check-unused-css.mjs
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readCss, readSources } from "./read-css.mjs";

/** The live chat also runs alone, so its page is outside src. */
const CHAT = "labs/live-chat/page.html";

const EXHIBIT = /^src\/exhibits\//;
const LAYERS = "src/styles/layers.css";
const PART = /::view-transition-(group|image-pair|old|new)\(([^)]+)\)(.*)$/;
const LONGER = { animation: /^animation-/, background: /^background-/, font: /^font-|^line-height$/, transition: /^transition-/ };

const lineOf = (text, index) => text.slice(0, index).split("\n").length;
const withoutStyles = (text) => text.replace(/<style[^>]*>[\s\S]*?<\/style>/g, "");
const sheetsOf = (file, text) =>
  file.endsWith(".css")
    ? [{ css: text, from: 0 }]
    : file.endsWith(".astro") ? [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => ({ css: m[1], from: lineOf(text, m.index + m[0].indexOf(m[1])) - 1 })) : [];

const listOf = (selector) => {
  let depth = 0;
  return [...selector].reduce((list, sign) => {
    depth += { "(": 1, ")": -1 }[sign] ?? 0;
    if (sign === "," && !depth) list.push("");
    else list[list.length - 1] += sign;
    return list;
  }, [""]).map((one) => one.trim());
};
const selectorsOf = (within) => within.filter((block) => !block.startsWith("@")).reduce((outer, block) =>
  listOf(block).flatMap((inner) => (outer.length ? outer.map((one) => (inner.includes("&") ? inner.replaceAll("&", one) : `${one} ${inner}`)) : [inner])), []);

// shortcut: it takes for granted that both sheets are on one page, name the pages of a sheet when a part of a move has its rules in a page without turn.css.
const coversTransitionPart = (later, earlier) => {
  const [wide, narrow] = [later.match(PART), earlier.match(PART)];
  return Boolean(wide && narrow) && wide.index === 0 && !wide[3] && wide[1] === narrow[1] && (wide[2] === "*" || wide[2] === narrow[2]);
};

export function unusedCss(files) {
  const problems = [];
  const order = files[LAYERS].match(/@layer\s+([^;{]+);/)[1].split(",").map((name) => name.trim());
  const site = Object.entries(files).filter(([file]) => !EXHIBIT.test(file));
  const rules = [], frames = [], classes = [];
  for (const [file, text] of site) for (const { css, from } of sheetsOf(file, text)) {
    const { declarations, blocks } = readCss(css);
    for (const { prelude, line } of blocks) {
      if (prelude.startsWith("@keyframes")) frames.push({ file, line: from + line, name: prelude.split(/\s+/)[1] });
      else if (!prelude.startsWith("@")) for (const [, name] of prelude.replace(/\[[^\]]*\]/g, "").matchAll(/\.(-?[A-Za-z_][\w-]*)/g)) classes.push({ file, line: from + line, name });
    }
    for (const { name, value, line, within } of declarations) {
      if (name.startsWith("--") || within.some((block) => block.startsWith("@keyframes"))) continue;
      const layer = order.indexOf(within.find((block) => block.startsWith("@layer"))?.split(/\s+/)[1]);
      if (layer < 0 || /!important/.test(value)) continue;
      rules.push({ file, line: from + line, name, layer, selectors: selectorsOf(within), hasCondition: within.some((block) => /^@(?!layer)/.test(block)) });
    }
  }

  const always = rules.filter(({ hasCondition }) => !hasCondition);
  for (const rule of rules) {
    const winners = rule.selectors.map((selector) => always.find((other) => other.layer > rule.layer && (other.name === rule.name || LONGER[other.name]?.test(rule.name)) && other.selectors.some((one) => coversTransitionPart(one, selector))));
    if (winners.length && winners.every(Boolean)) problems.push(`${rule.file}:${rule.line}: ${rule.name} of ${rule.selectors[0]} never applies, because ${winners[0].file}:${winners[0].line} sets it in the later layer ${order[winners[0].layer]}`);
  }

  const markup = site.map(([file, text]) => (/\.(?:css|test\.\w+)$/.test(file) ? "" : withoutStyles(text))).join("\n");
  const words = new Set(markup.match(/[\w-]+/g));
  const starts = ["lucide-", ...[...markup.matchAll(/([\w-]+-)\$\{/g)].map(([, start]) => start)];   // the icons get their class from the library
  const ends = [...markup.matchAll(/\$\{[^}]*\}(-[\w-]+)/g)].map(([, end]) => end);
  // A material is one whole file, also while the site uses only a part of it.
  for (const { file, line, name } of classes) if (!file.startsWith("src/styles/materials/") && !words.has(name) && !starts.some((start) => name.startsWith(start)) && !ends.some((end) => name.endsWith(end))) problems.push(`${file}:${line}: no page and no script has the class ${name}`);

  const played = site.flatMap(([file, text]) => [file.endsWith(".css") ? "" : withoutStyles(text), ...sheetsOf(file, text).flatMap(({ css }) => readCss(css).declarations.filter(({ name }) => /^animation|^--/.test(name)).map(({ value }) => value))]).join("\n");
  for (const { file, line, name } of frames) if (!new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(played)) problems.push(`${file}:${line}: nothing plays the keyframes ${name}`);
  return [...new Set(problems)];
}

export function readPieces(root) {
  const folder = path.join(root, "src/small-things/code");
  return Object.fromEntries(readdirSync(folder).map((name) => [`src/small-things/code/${name}`, readFileSync(path.join(folder, name), "utf8")]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.join(import.meta.dirname, "..");
  const problems = unusedCss({ ...readSources(root), ...readPieces(root), [CHAT]: readFileSync(path.join(root, CHAT), "utf8") });
  if (problems.length) {
    console.error(`unused CSS, ${problems.length} problem(s):\n${problems.map((line) => `  ${line}`).join("\n")}`);
    process.exitCode = 1;
  } else console.log("unused CSS check passed");
}
