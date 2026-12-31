/**
 * The custom properties and layers of the site, as docs/adr/0014 and 0018 decide them, and the one script that reads the history.
 * Run: node scripts/check-names.mjs
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readCss, readSources } from "./read-css.mjs";

const TOKENS = "src/styles/thejase/tokens.css";
const BRANDS = "src/site/brands.ts";
/** Files of the pages that have a look of their own, with other names. */
const OLDER = /^src\/(?:styles\/(?:base|reset|site|utilities|lcars|layers)\.css|content\/|pages\/(?:labs|resume-lcars))/;
const EXHIBIT = /^src\/exhibits\/([^/]+)\//;
const NAME = /(?<![\w-])--[A-Za-z_][\w-]*/g;
/** What a component may set again: it turns a part of the page to other colors. */
const RESET = new Set(["--thejase-color-brand", "--thejase-color-on-brand", "--thejase-color-logo", "--thejase-color-background", "--thejase-turn"]);
const MATERIALS = /^src\/styles\/(?:materials|aspects)\//;
const CONTRACT = "src/styles/aspects/contract.css";
const OPTION = /--thejase-(?:relief|finish|ink|hologram|logo|stack|pull|light)(?:-[\w-]*\w|\b)/g;
const SHARED = /(?<![\w-])(--thejase-(?:tile|company|move|pager|control|form|table)-[\w-]*\w)["'`]?\s*[:,]/g;
const PUBLIC_PIECE_PROPERTIES = new Set(["--film-disc", "--strip-open"]);
/** An option of a small thing. The thing gives it a default, and the table sets it. */
const OPTION_OF_A_THING = /^--thejase-(?:answer|chat|dial|drum|film|finish|foil|globe|ink|invite|keyboard|light|messages|pull|relief|stay|strip|table|task|thermostat|weather)(?:-|$)/;
const OUTSIDE_LAYERS = /^@(?:layer|font-face|property|keyframes|view-transition|page|import)\b/;

const READS_HISTORY = /\bnavigation\??\.(?:entries|currentEntry|traverseTo|back)\b|\bhistory\.(?:back|go)\(/g;
const MAY_READ_HISTORY = new Set(["src/scripts/order.js", "src/scripts/last-tile.js"]);

const lineOf = (text, index) => text.slice(0, index).split("\n").length;

/** Every sheet of a file: the file itself, or its style blocks with the line each starts on. */
const sheetsOf = (file, text) =>
  file.endsWith(".css")
    ? [{ css: text, from: 0 }]
    : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => ({ css: m[1], from: lineOf(text, m.index) - 1 }));

const registered = (css) => [...css.matchAll(/@property\s+(--[\w-]+)\s*\{[^}]*syntax:\s*"([^"]*)"/g)].map(([, name, syntax]) => ({ name, syntax }));

const isLength = (value) => /^-?[\d.]+(?:px|r?em|ch|%|[sdl]?v(?:w|h|min|max|i|b)|cq\w+)$/.test(value.trim());
const isNumber = (value) => /^-?[\d.]*[1-9][\d.]*$/.test(value.trim());

function classesOf(text) {
  const styles = [...text.matchAll(/<style is:global>([\s\S]*?)<\/style>/g)].map(([, css]) => css).join("\n");
  const { blocks } = readCss(styles);
  const everywhere = blocks.filter(({ within }) => within.every((outer) => outer.startsWith("@"))).flatMap(({ prelude }) => [...prelude.matchAll(/(?:^|,)\s*\.([\w-]+)(?=\s*(?:,|$|:))/g)].map(([, name]) => name));
  const markup = text.replace(/<style[\s\S]*?<\/style>/g, "");
  const used = [...markup.matchAll(/\bclass(?::list)?=(?:"([^"]*)"|\{([^\n]*?)\}[ >/])/g)].flatMap(([, plain = "", list = ""]) => [...plain.split(/\s+/), ...[...list.matchAll(/"([\w -]+)"|\b([\w-]+):/g)].flatMap(([, words = "", key = ""]) => [...words.split(" "), key])]).filter(Boolean);
  return { everywhere: new Set(everywhere), used: new Set(used), styles };
}

export function sharedClasses(files) {
  const components = Object.entries(files).filter(([file]) => /^src\/components\/(?!labs\/).*\.astro$/.test(file)).map(([file, text]) => ({ file, ...classesOf(text) }));
  return components.flatMap(({ file, everywhere }) =>
    components.filter((other) => other.file !== file).flatMap(({ file: other, used, styles }) =>
      [...everywhere].filter((name) => used.has(name) && new RegExp(`\\.${name}(?![\\w-])`).test(styles)).map((name) => `${other}: the class ${name} also gets the rules of .${name} in ${file}. Give one of them another name.`)));
}

function filesLoadedBy(page, files) {
  const found = new Set([page]);
  for (const file of found)
    for (const [, target] of files[file].matchAll(/(?:\bfrom|\bimport|@import)\s+["'](\.{1,2}\/[^"'?]+)["']/g)) {
      const whole = path.posix.join(path.posix.dirname(file), target);
      if (files[whole] !== undefined) found.add(whole);
    }
  return [...found];
}

const partOf = (file) => file.match(/^src\/components\/[\w-]+(?=\/)/)?.[0] ?? "the page";

// https://developer.mozilla.org/docs/Web/CSS/@property registers a name for the whole document, private or not.
export function sharedRegistrations(files) {
  const css = Object.fromEntries(Object.entries(files).map(([file, text]) => [file, sheetsOf(file, text)]));
  const problems = [];
  for (const page of Object.keys(files).filter((file) => /^src\/pages\/.*\.astro$/.test(file))) {
    const loaded = filesLoadedBy(page, files);
    const owners = loaded.flatMap((file) => css[file].flatMap((sheet) => registered(sheet.css).filter(({ name }) => name.startsWith("--_")).map(({ name, syntax }) => ({ name, syntax, file }))));
    for (const file of loaded)
      for (const sheet of css[file])
        for (const { name, line } of readCss(sheet.css).declarations) {
          const owner = owners.find((one) => one.name === name && partOf(one.file) !== partOf(file));
          if (owner) problems.push(`${file}:${sheet.from + line}: ${name} is registered as ${owner.syntax} in ${owner.file}, for every part of ${page} (give the name here another word)`);
        }
  }
  return problems;
}

export function privateProblems(files) {
  const site = Object.entries(files).filter(([file]) => !EXHIBIT.test(file) && !OLDER.test(file) && !/^src\/design-system\//.test(file));
  const registeredIn = new Map();
  for (const [file, text] of site) for (const [, name] of text.matchAll(/@property\s+(--_[\w-]+)/g)) registeredIn.set(name, file);
  return site.flatMap(([file, text]) => {
    const code = text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
    const at = (name) => `${file}:${lineOf(code, code.search(new RegExp(`${name}(?![\\w-])`)))}`;
    const timelines = [...code.matchAll(/timeline[\w-]*:\s*(--_[\w-]+)/g)].map(([, name]) => name);
    const read = new Set([...timelines, ...[...code.matchAll(/(?:var|getPropertyValue)\(\s*["']?(--_[\w-]+)/g)].map(([, name]) => name)]);
    const named = new Set([...code.matchAll(/(?<![\w-])(--_[\w-]+)/g)].map(([, name]) => name));
    const set = new Set([...timelines, ...[...code.matchAll(/(?:@property\s+(--_[\w-]+))|(?:["'`]?(--_[\w-]+)["'`]?\s*[:,])/g)].map(([, one, two]) => one ?? two)]);
    if (/--_\$\{/.test(code)) return [];   // it puts the names together, one for each size
    return [...named].flatMap((name) => {
      if (!set.has(name)) return [`${at(name)}: ${name} is read here and set in another file. Give it a --thejase- name`];
      if (!read.has(name)) return [`${at(name)}: ${name} is set here and read in another file, or nowhere. Give it a --thejase- name, or take it out`];
      const owner = registeredIn.get(name);
      return owner && owner !== file ? [`${at(name)}: ${name} is registered for the whole page in ${owner}, so its type holds here too. Give one of the two another name`] : [];
    });
  });
}

export function nameProblems(files) {
  const problems = [];
  const open = {};
  const tokens = new Map(readCss(files[TOKENS] ?? "").declarations.filter(({ name }) => name.startsWith("--")).map(({ name, value }) => [name, value]));
  for (const [file, text] of Object.entries(files)) if (MATERIALS.test(file)) for (const [name] of text.matchAll(OPTION)) RESET.add(name), tokens.set(name, "");
  for (const { name } of registered(files[CONTRACT] ?? "")) RESET.add(name), tokens.set(name, "");
  for (const [file, text] of Object.entries(files)) if (file.startsWith("src/components/")) for (const { name } of registered(text)) RESET.add(name), tokens.set(name, tokens.get(name) ?? "");
  for (const [file, text] of Object.entries(files)) if (!EXHIBIT.test(file)) for (const [, name] of text.matchAll(SHARED)) RESET.add(name), tokens.set(name, tokens.get(name) ?? "");
  for (const [file, text] of Object.entries(files)) if (file.startsWith("src/small-things/code/")) for (const [, name] of text.matchAll(/(--thejase-[\w-]*\w)\s*:/g)) RESET.add(name), tokens.set(name, tokens.get(name) ?? "");
  problems.push(...privateProblems(files));
  const all = Object.values(files).join("\n");
  for (const [file, text] of Object.entries(files))
    if (!EXHIBIT.test(file))
      for (const { 1: name, index } of text.matchAll(SHARED))
        if (!new RegExp(`(?:var|getPropertyValue)\\(\\s*["'\`]?${name}(?![\\w-])|style\\(${name}(?![\\w-])|\\b(?:read|of|numberOf|pxOf)\\([^)]*["'\`]${name}["'\`]`).test(all)) problems.push(`${file}:${lineOf(text, index)}: nobody reads ${name}, so take it out`);
  for (const [name] of (files[BRANDS] ?? "").matchAll(/--thejase-[\w-]+/g)) if (!tokens.has(name)) tokens.set(name, "");
  const byColor = new Map([...tokens].filter(([, value]) => /^#[\da-f]{3,8}$/i.test(value)).map(([name, value]) => [value.toLowerCase(), name]));

  for (const [file, text] of Object.entries(files)) {
    if (OLDER.test(file) || file.endsWith(".html")) continue;
    const company = file.match(EXHIBIT)?.[1];
    const fail = (line, reason) => problems.push(`${file}:${line}: ${reason}`);
    const types = new Map();

    for (const { css, from } of sheetsOf(file, text)) {
      for (const { name, syntax } of registered(css)) {
        if (types.has(name)) fail(from + 1, `${name} is registered twice`);
        types.set(name, syntax);
      }
      const { declarations } = readCss(css);
      for (const { name, value, line } of declarations) {
        const at = from + line;
        if (company) {
          if (name.startsWith("--") && !name.startsWith("--_") && !name.startsWith(`--${company}-`)) (open[file.split("/").slice(2, 4).join("/")] ??= new Set()).add(name);
          continue;
        }
        if (name.startsWith("--")) {
          if (OPTION_OF_A_THING.test(name)) continue;
          if (!/^--(?:_|thejase-)/.test(name)) fail(at, `${name} has no owner (a token of the site begins with --thejase-, a name inside one component with --_)`);
          else if (name.startsWith("--thejase-") && file !== TOKENS && !RESET.has(name) && !types.has(name) && !tokens.has(name)) fail(at, `${name} is a token, and tokens stand in ${TOKENS}`);
          else if (name.startsWith("--thejase-") && file !== TOKENS && !RESET.has(name) && tokens.has(name)) fail(at, `${name} may only be set in ${TOKENS}`);
          const type = types.get(name);
          if ((type === "<number>" && isLength(value)) || (type === "<length>" && isNumber(value))) fail(at, `${name} is registered as ${type}, so ${value} falls back without a word`);
        }
        if (file === TOKENS) continue;
        for (const [color] of value.matchAll(/#[\da-f]{3,8}\b/gi)) if (byColor.has(color.toLowerCase()) && !/mask|shadow/.test(name)) fail(at, `${color} is ${byColor.get(color.toLowerCase())}`);
      }
    }

    if (company) {
      if (!/\.(?:astro|js|json)$/.test(file) && /--thejase-(?!font-brand|turn|tile-own-logo(?![\w-]))[\w-]+/.test(text)) fail(1, `reads ${text.match(/--thejase-(?!font-brand|turn|tile-own-logo(?![\w-]))[\w-]+/)[0]}, and an exhibit shares nothing with the site`);
      continue;
    }
    if (!MAY_READ_HISTORY.has(file)) for (const match of text.matchAll(READS_HISTORY)) fail(lineOf(text, match.index), `${match[0]} reads the history, so ask _pages.wallBehind() or _pages.go() of src/scripts/order.js`);
    for (const match of text.matchAll(NAME)) {
      const [name] = match;
      if (name.startsWith("--thejase-") && !OPTION_OF_A_THING.test(name) && !tokens.has(name) && !types.has(name) && name !== "--thejase-turn" && !name.endsWith("-")) fail(lineOf(text, match.index), `${name} does not exist`);
    }
    for (const { css, from } of sheetsOf(file, text)) {
      let rest = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@(?:import|layer)[^{};]*;/g, "");
      for (let was; was !== rest; ) {
        was = rest;
        rest = rest
          .replace(/@(?:media|supports|container)[^{};]*\{\s*\}/g, "")
          .replace(/\{[^{}]*\}/g, "§")
          .replace(/@[\w-]+[^{};§]*§/g, (found) => (OUTSIDE_LAYERS.test(found) ? "" : found));
      }
      if (rest.trim()) fail(from + 1, `a rule stands outside the layers: ${rest.trim().slice(0, 60).replace(/\s+/g, " ")}`);
    }
  }
  problems.push(...sharedClasses(files), ...sharedRegistrations(files));
  return { problems: [...new Set(problems)], open: Object.entries(open).map(([exhibit, names]) => `${exhibit}: ${names.size} names without --${exhibit.split("/")[0]}- or --_`) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { problems, open } = nameProblems(readSources(path.join(import.meta.dirname, "..")));
  if (open.length) console.log(`still open in the exhibits:\n${open.map((line) => `  ${line}`).join("\n")}`);
  if (problems.length) {
    console.error(`name check failed, ${problems.length} problem(s):\n${problems.map((line) => `  ${line}`).join("\n")}`);
    process.exitCode = 1;
  } else console.log("name check passed");
}
