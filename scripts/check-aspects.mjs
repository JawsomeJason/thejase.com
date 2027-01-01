/**
 * Holds the contract of docs/adr/0025: a class or a variant says what a thing is, and a registered property says how it looks.
 * Run: node scripts/check-aspects.mjs
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KEPT, cssWithItsLines, inventory, selectorsIn, looksOf } from "./css-inventory.mjs";
import { readCss, readSources } from "./read-css.mjs";

const ASPECT = /^src\/styles\/aspects\//;
const CONTRACT = "src/styles/aspects/contract.css";
const INK_FILE = /^src\/styles\/aspects\/[\w-]+-ink\.css$/;
const WORD_INK = /^\.word-ink(?![\w-])/;
const EXHIBIT = /^src\/exhibits\//;
const OLDER_ASPECT = /^src\/styles\/materials\//;

const ANY_VALUE = new Set(["inherit", "initial", "unset", "revert", "revert-layer"]);

const quotedWordsIn = (code) => [...code.matchAll(/(["'`])((?:(?!\1)[^\\\n])*)\1/g)].flatMap(([, , text]) => text.replace(/\$\{[^}]*\}/g, " ").split(/\s+/)).filter((word) => /^-?[A-Za-z_][\w-]*$/.test(word));
const within = (text, from) => {
  let depth = 0, at = from;
  do { depth += { "{": 1, "(": 1, "}": -1, ")": -1 }[text[at]] ?? 0; at++; } while (depth && at < text.length);
  return text.slice(from, at);
};
export function classesOf(text) {
  const found = [];
  const add = (index, words) => { for (const word of words) found.push({ word, line: text.slice(0, index).split("\n").length }); };
  for (const { 0: whole, 1: value, index } of text.matchAll(/(?<![\w-])class(?::list)?=("[^"]*"|'[^']*'|\{|[\w-]+)/g)) {
    if (value !== "{") { add(index, value.replace(/["']/g, "").split(/\s+/)); continue; }
    const code = within(text, index + whole.length - 1);
    add(index, [...quotedWordsIn(code.replace(/[=!]==?\s*(["'`]).*?\1/g, "").replace(/\[\s*(["'`])[\w-]+\1\s*\]/g, "")), ...[...code.matchAll(/[{,]\s*([a-z][\w-]*)\s*:/g)].map(([, key]) => key)]);
  }
  for (const { 0: whole, index } of text.matchAll(/\bclassList\.(?:add|toggle|replace)\(/g)) add(index, quotedWordsIn(within(text, index + whole.length - 1)));
  for (const { 0: whole, index } of text.matchAll(/\bclassName\s*[:+]?=?\s*(?:"[^"\n]*"|'[^'\n]*'|`[^`]*`)/g)) add(index, quotedWordsIn(whole));
  return found;
}

const withoutStates = (selector = "") => selector.replace(/(?:\[[^\]]*\]|::?[\w-]+(?:\([^()]*(?:\([^()]*\)[^()]*)*\))?)+/g, "").trim();
const namesStyledBy = (rule) => {
  if (!rule.length) return [[]];
  return selectorsIn(rule.at(-1)).flatMap((selector) => {
    const last = withoutStates(selector).split(/[\s>+~]+/).at(-1);
    const own = [...last.matchAll(/\.([\w-]+)|#[\w-]+/g)].map(([id, name]) => name ?? id);
    return last === "" || last.startsWith("&") ? namesStyledBy(rule.slice(0, -1)).map((outer) => [...outer, ...own]) : [own];
  });
};
const SURFACE = /(?:^|-)(?:card|panel|sheet|pane)$/, SURFACES = /(?:^|-)(?:cards|panels|sheets|panes)$/;
const ELEMENT = /<([A-Za-z][\w-]*)((?:"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\}|[^>"'{])*)>/g;
const isControl = (tag, attributes) => /^(?:a|button|summary)$/.test(tag) || /\brole=["'](?:button|link|menuitem|tab|option|switch)["']/.test(attributes);

export function surfaceProblems(files) {
  const problems = [], tagsOf = {};
  const site = Object.entries(files).filter(([file]) => !EXHIBIT.test(file));
  for (const [file, text] of site) if (/\.(?:astro|html|mdx)$/.test(file)) for (const { 0: whole, 1: tag, 2: attributes, index } of text.matchAll(ELEMENT)) {
    const line = text.slice(0, index).split("\n").length;
    for (const { word } of classesOf(whole)) {
      (tagsOf[word] ??= []).push(isControl(tag, attributes));
      if (SURFACE.test(word) && isControl(tag, attributes)) problems.push(`${file}:${line}: "${word}" names a surface that holds things, and <${tag}> is a control. Call it a tile or a button, or put the control inside`);
      if (SURFACES.test(word) && /^\s*(?:\{[^<]*)?<li[^>]*>\s*<(?:a|button)\b/.test(text.slice(index + whole.length))) problems.push(`${file}:${line}: "${word}" holds controls. Name the list for them, such as tiles or buttons`);
    }
  }
  for (const [file, text] of site) for (const { name, value, line, within } of readCss(cssWithItsLines(file, text)).declarations) {
    if (name !== "--thejase-relief" || value.trim() !== "debossed") continue;
    const rule = within.filter((one) => !one.startsWith("@"));
    if (!rule.some((one) => /:active|\[aria-(?:pressed|checked|expanded)/.test(one.replace(/:has\(>\s*(?::is\()?(?:a|button)\b(?:[^()]|\([^()]*\))*\)+/g, "")))) continue;
    for (const names of namesStyledBy(rule)) for (const word of names) if (SURFACE.test(word) || (tagsOf[word] && !tagsOf[word].includes(true))) problems.push(`${file}:${line}: "${word}" goes down when somebody presses it, and it is no control. Use <a> or <button>, or let only the control in it go down`);
  }
  return problems;
}

const FLAG_SET = /^--thejase-[\w-]+$/;
const NO_BEFORE = /(?:^|[\s>+~(,])(?:input|textarea|select|img|video|svg)(?![\w-])/;

export const contractOf = (css) =>
  Object.fromEntries([...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/@property\s+(--[\w-]+)\s*\{([^}]*)\}/g)].map(([, name, body]) => {
    const syntax = body.match(/syntax:\s*"([^"]*)"/)?.[1] ?? "";
    const values = /^[a-z-]+(?:\s*\|\s*[a-z-]+)+$/.test(syntax) ? syntax.split("|").map((one) => one.trim()) : undefined;
    return [name, { values, inherits: /inherits:\s*true/.test(body), initial: body.match(/initial-value:\s*([^;]+)/)?.[1].trim() }];
  }));

const wordsAsked = (within) => within.filter((one) => /^@container/.test(one) && !/\bnot\b/.test(one)).flatMap((one) => [...one.matchAll(/style\(\s*(--[\w-]+)\s*:\s*([\w-]+)/g)].map(([, name, word]) => `${name}: ${word}`));
/* A shorthand sets its parts, but border sets no radius. */
const isPartOf = (one, other) => one === other || [one, other].every((name) => name !== "border-radius") && (one.startsWith(`${other}-`) || other.startsWith(`${one}-`));
const flagsAsked = (asked) => Map.groupBy(asked, (one) => one.split(":")[0]);
const canMeet = (one, other) => { const theirs = flagsAsked(other); return [...flagsAsked(one)].every(([flag, words]) => !theirs.has(flag) || words.some((word) => theirs.get(flag).includes(word))); };

const RECORD = "docs/adr/0025-a-class-says-what-a-property-says-how.md";
function rowsUnder(text, headRow) {
  const lines = text.split("\n"), from = lines.indexOf(headRow);
  if (from < 0) return [];
  const rows = lines.slice(from + 2);
  return rows.slice(0, rows.findIndex((line) => !line.startsWith("|"))).flatMap((line) => {
    const [names, ...rest] = line.split("|").slice(1, -1).map((cell) => cell.trim());
    return [...names.matchAll(/`([^`]+)`/g)].map(([, name]) => [name, rest]);
  });
}

export function recordProblems(record, contract, kept) {
  const problems = [], differ = (what, written, there) => {
    for (const name of there) if (!written.includes(name)) problems.push(`${RECORD}: the table has no ${what} ${name}`);
    for (const name of written) if (!there.includes(name)) problems.push(`${RECORD}: the table has the ${what} ${name}, and the code does not`);
  };
  const properties = Object.fromEntries(rowsUnder(record, "| Property | Kind | Inherits | Values |"));
  differ("property", Object.keys(properties), Object.keys(contract));
  for (const [name, { values, inherits }] of Object.entries(contract)) if (properties[name]) {
    const [kind, inherited, words] = properties[name];
    if ((inherited === "Yes") !== inherits) problems.push(`${RECORD}: ${name} ${inherits ? "inherits" : "does not inherit"}, and the table says otherwise`);
    if ((kind === "Flag") !== Boolean(values) || (values && words !== values.map((word) => `\`${word}\``).join(", "))) problems.push(`${RECORD}: ${name} has ${values ? `the words ${values.join(", ")}` : "no list of words"}, and the table says otherwise`);
  }
  const classes = Object.fromEntries(rowsUnder(record, "| Class | Reason |"));
  differ("class", Object.keys(classes), Object.keys(kept));
  for (const [name, { why }] of Object.entries(kept)) if (classes[name] && classes[name][0].replaceAll("`", "") !== why) problems.push(`${RECORD}: the reason for the class ${name} is not the one in scripts/css-inventory.mjs`);
  return problems;
}

export function aspectProblems(files) {
  const problems = [];
  const contract = contractOf(files[CONTRACT] ?? "");
  const flags = Object.fromEntries(Object.entries(contract).filter(([, { values }]) => values));
  for (const [name, { values, inherits, initial }] of Object.entries(flags)) {
    if (inherits) problems.push(`${CONTRACT}: the flag ${name} inherits, so everything inside the thing gets the look too. Write inherits: false`);
    if (initial !== values[0]) problems.push(`${CONTRACT}: the flag ${name} starts as ${initial}. Its first word is the one for off, and it starts with that`);
  }

  for (const [file, text] of Object.entries(files)) if (INK_FILE.test(file)) for (const [, reach] of text.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(@import\b|url\(|image-set\(|\[data-brand\b)/g))
    problems.push(`${file}: an ink reaches out of its file with "${reach}". It knows only the contract and the tokens, so that any word or drawing can wear it`);

  const site = Object.fromEntries(Object.entries(files).filter(([file]) => !EXHIBIT.test(file)));

  /* An option of the whole site has the words of a flag, and a component hands it to its thing. */
  const options = Object.assign({}, ...Object.values(site).map(contractOf));
  const isOption = (word, { values }) => { const option = options[/^var\((--[\w-]+)\)$/.exec(word)?.[1]]; return option?.inherits && [...option.values ?? []].sort().join() === [...values].sort().join(); };

  for (const { file, line, looks } of inventory(site)) for (const name of looks) problems.push(`${file}:${line}: the class "${name}" says how a thing looks. Name the thing, and set a flag of ${CONTRACT} on it`);
  for (const [file, text] of Object.entries(site)) if (/\.(?:astro|html|mdx|[jt]s|mjs)$/.test(file))
    for (const { word, line } of classesOf(text)) for (const name of looksOf(`.${word}`, file)) problems.push(`${file}:${line}: the class "${name}" says how a thing looks. Name the thing, and set a flag of ${CONTRACT} on it`);

  const says = (file, word) => `${file}: the variant "${word}" says how the thing looks. Name what it is for, such as primary, and switch the look on with a flag`;
  const VARIANTS = [/\b(?:variant\??\s*:|type\s+\w*Variant\w*\s*=)\s*((?:\|?\s*["'][\w-]+["']\s*)+)/g, /\bvariant=(["'][\w-]+["'])/g, /\bdata-variant=(["']?[\w-]+["']?)/g];
  for (const [file, text] of Object.entries(site)) for (const form of VARIANTS) for (const [, list] of text.matchAll(form))
    for (const word of list.match(/[\w-]+/g)) if (looksOf(`.${word}`).length) problems.push(says(file, word));

  const boxes = { position: [], isolation: [] };
  for (const [file, text] of Object.entries(site)) for (const { name, within } of readCss(cssWithItsLines(file, text)).declarations)
    if (name in boxes) boxes[name].push(...namesStyledBy(within.filter((one) => !one.startsWith("@"))).filter((names) => names.length));
  for (const [file, text] of Object.entries(site)) {
    const css = cssWithItsLines(file, text);
    if (!css) continue;
    const { declarations, blocks } = readCss(css);
    for (const { prelude, line } of blocks) if (/:(?:is|where)\((?:[^()]|\([^()]*\))*::/.test(prelude)) problems.push(`${file}:${line}: a browser drops ::before inside :is() and :where() without a word. Write the selectors one after the other`);
    for (const { prelude, line } of blocks) for (const [, name, value] of prelude.matchAll(/style\(\s*(--[\w-]+)\s*(?::\s*([\w-]+))?/g)) {
      if (!ASPECT.test(file) && name in flags) problems.push(`${file}:${line}: only the file of an aspect asks for ${name}. Set it here, and read it in src/styles/aspects/`);
      if (!name.startsWith("--thejase-")) continue;
      if (!ASPECT.test(file) && name in flags) continue;
      if (!(name in flags)) problems.push(`${file}:${line}: ${name} is no flag. Register it in ${CONTRACT} with a closed list of words`);
      else if (value && !flags[name].values.includes(value)) problems.push(`${file}:${line}: ${name} has no word "${value}", only ${flags[name].values.join(", ")}`);
    }
    for (const { name, value, line, within } of declarations) {
      const flag = FLAG_SET.test(name) && flags[name];
      if (!flag || within.some((one) => /^@property/.test(one))) continue;
      const word = value.replace(/\s*!important$/, "").trim();
      if (ANY_VALUE.has(word)) continue;
      if (isOption(word, flag)) continue;
      if (!flag.values.includes(word)) { problems.push(`${file}:${line}: ${name} has no word "${word}", only ${flag.values.join(", ")}. A browser takes a wrong word for ${flag.initial}`); continue; }
      if (word === flag.initial || name === "--thejase-ink") continue;
      const rule = within.filter((one) => !one.startsWith("@"));
      if (NO_BEFORE.test(selectorsIn(rule.at(-1) ?? "").map((one) => withoutStates(one).split(/[\s>+~]+/).at(-1)).join(","))) problems.push(`${file}:${line}: ${rule.at(-1)} draws no ::before, so ${name} does nothing there. Set it on the box around it`);
      const own = (wanted) => namesStyledBy(rule).every((names) => boxes[wanted].some((box) => box.every((name) => names.includes(name))));
      for (const wanted of ["position", "isolation"]) if (!own(wanted)) problems.push(`${file}:${line}: ${rule.at(-1)} sets ${name} and has no ${wanted}. A flag cannot give it to its own element. Write position: relative and isolation: isolate`);
    }
  }

  /* Firefox 162 works the new look out and does not paint it when a script writes a flag into the style of an element. */
  for (const [file, text] of Object.entries(site)) for (const { 1: name, index } of text.matchAll(/setProperty\(\s*["'`](--[\w-]+)/g))
    if (name in flags) problems.push(`${file}:${text.slice(0, index).split("\n").length}: a script writes the flag ${name}, and Firefox does not paint that. Switch a class or an attribute, and set the flag in CSS`);

  for (const [file, text] of Object.entries(site)) if (!file.endsWith(".css")) for (const [, name, word] of text.matchAll(/style=["'{`][^"'`>]*?(--thejase-[\w-]+)\s*:\s*([a-z-]+)/g))
    if (name in flags && !flags[name].values.includes(word)) problems.push(`${file}: ${name} has no word "${word}", only ${flags[name].values.join(", ")}`);

  const owners = [];
  for (const [file, text] of Object.entries(files)) if (ASPECT.test(file) && file !== CONTRACT) {
    const { declarations, blocks } = readCss(text);
    if (!INK_FILE.test(file) && declarations.some(({ name, value }) => name.startsWith("--thejase-") && value === "inherit") && declarations.some(({ name, within }) => !/^(?:--|animation|syntax|inherits|initial-value)/.test(name) && !within.some((one) => one.startsWith("@keyframes"))) && !/\b0cqw\b|,\s*inherit\)/.test(text.replace(/\/\*[\s\S]*?\*\//g, ""))) problems.push(`${file}: WebKit 27.2 keeps the old look when a property of the thing changes. Add 0cqw to one length of ::before`);
    for (const { prelude, line, within } of blocks) {
      if (prelude.startsWith("@") || within.some((one) => /^@keyframes/.test(one))) continue;
      const isAsked = within.some((one) => /^@container.*style\(/.test(one));
      for (const selector of selectorsIn(prelude)) {
        if (INK_FILE.test(file) && (isAsked && selector === "svg" || [...within, selector].some((one) => WORD_INK.test(one)))) continue;
        if (!isAsked) problems.push(`${file}:${line}: "${selector}" stands outside a style query, so it styles things that did not ask for the look`);
        if (!/::(?:before|after)$/.test(selector) || /[.#][A-Za-z_]/.test(selector.replace(/::.*$/, ""))) problems.push(`${file}:${line}: "${selector}" is not of this aspect. It may style ::before and ::after of the thing with the flag, and name no class`);
      }
    }
    for (const { name, value, line, within } of declarations) {
      if (name.startsWith("--") || within.some((one) => /^@(?:property|keyframes|layer base)/.test(one))) continue;
      const part = within.at(-1).match(/::\w+$/)?.[0], box = `${name} of ${part}`, asked = wordsAsked(within);
      const owner = owners.find((its) => its.file !== file && its.part === part && isPartOf(name, its.name) && !(its.name === name && its.value === value) && canMeet(asked, its.asked))?.file;
      owners.push({ file, part, name, value, asked });
      if (owner) problems.push(`${file}:${line}: ${box} belongs to ${owner}. Two aspects that write one property cannot stand on one thing`);
    }
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = readSources(path.join(import.meta.dirname, ".."));
  const problems = [...aspectProblems(files), ...surfaceProblems(files), ...recordProblems(readFileSync(path.join(import.meta.dirname, "..", RECORD), "utf8"), contractOf(files[CONTRACT]), KEPT)];
  console.log(problems.join("\n") || "aspects: ok");
  process.exitCode = problems.length ? 1 : 0;
}
