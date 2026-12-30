import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const QUERIES = { wide: "56.25rem", "form-stacked": "27em" };

const TOKENS = "src/styles/tokens/";
const PRIMITIVE = `${TOKENS}primitive.css`;
const SEMANTIC = `${TOKENS}semantic.css`;
const COMPONENTS = "src/styles/components/";
const NAMED_FOR_FILE = /^src\/styles\/(?:components|page)\/([\w-]+)\.css$/;
const LAYERS = '@import "../layers.css";';

const KEEP_OWN_VALUES = [
  // scripts/check-names.mjs looks after the wall, the table, the company pages and the exhibits.
  /^src\/(exhibits|site|wall|scripts)\//,
  /^src\/styles\/(thejase\/|materials\/|wall\.css|page\.css|company\.css|contact\.css|page\/(controls|move|turn|walk)\.css)/,
  /^src\/components\/(wall\/|company\/|table\/|design-system\/|Breadcrumb\.astro|Button\.astro|FilmPlayer\.astro|Masthead\.astro|Footer\.astro|Pager\.astro|Strip\.astro|Page\.astro|ContactForm\.astro|SiteHead\.astro|SiteMenu\.astro)/,
  /^src\/pages\/(index|resume|404|accessibility|\[company\]|contact\/[\w-]+)\.astro$/,
  /^src\/styles\/lcars\.css$/,
  /^src\/(home|pages\/labs|content)\//,
  /^src\/pages\/resume-lcars\.astro$/,
  /^src\/(design-system|pages\/design-system)\//,
];

const LENGTH_OR_TIME =
  /(?<![\w.#-])[-+]?(?:\d+\.?\d*|\.\d+)(?:px|r?em|r?ex|r?ch|r?cap|r?ic|r?lh|[sdl]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max)|cm|mm|in|pt|pc|q|m?s)\b/gi;
const FUNCTION = /#[\da-f]{3,8}\b|(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|cubic-bezier)\(/i;
const TYPE_PROPERTY = /^(font-size|font-weight|line-height|letter-spacing|word-spacing)$/;
const WEIGHT_WORD = /\b(?:bold|bolder|lighter)\b/i;
const COLOR_PROPERTY = /color|background|border|outline|fill|stroke|shadow|decoration|rule|mask|filter|image/;
const words = (list) => new RegExp(`(?<![\\w-])(?:${list.trim().split(/\s+/).join("|")})(?![\\w-])`, "i");
// https://www.w3.org/TR/css-color-4/#named-colors
const NAMED_COLOR = words(`
  aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood
  cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgr[ae]y
  darkgreen darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue
  darkslategr[ae]y darkturquoise darkviolet deeppink deepskyblue dimgr[ae]y dodgerblue firebrick floralwhite forestgreen
  fuchsia gainsboro ghostwhite gold goldenrod gr[ae]y green greenyellow honeydew hotpink indianred indigo ivory khaki
  lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgr[ae]y
  lightgreen lightpink lightsalmon lightseagreen lightskyblue lightslategr[ae]y lightsteelblue lightyellow lime limegreen
  linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue
  mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace
  olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru
  pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell
  sienna silver skyblue slateblue slategr[ae]y snow springgreen steelblue tan teal thistle tomato turquoise violet wheat
  white whitesmoke yellow yellowgreen`);
// https://www.w3.org/TR/css-color-4/#css-system-colors
const SYSTEM_COLOR = words(`
  AccentColor AccentColorText ActiveText ButtonBorder ButtonFace ButtonText Canvas CanvasText Field FieldText GrayText
  Highlight HighlightText LinkText Mark MarkText SelectedItem SelectedItemText VisitedText`);

const blank = (text) => text.replace(/[^\n]/g, " ");

// shortcut: a regex reader instead of a CSS parser dependency, swap in a parser if a stylesheet needs a semicolon inside an unquoted url().
export function readCss(css) {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, blank);
  const declarations = [];
  const blocks = [];
  const open = [];
  for (const match of source.matchAll(/((?:"[^"]*"|'[^']*'|[^{};"'])*)([{};]|$)/g)) {
    const text = match[1].trim();
    const line = source.slice(0, match.index + match[1].search(/\S|$/)).split("\n").length;
    if (match[2] === "{") {
      blocks.push({ prelude: text, line, within: [...open] });
      open.push(text);
      continue;
    }
    const [, name, value] = text.match(/^([\w-]+)\s*:\s*([\s\S]*)$/) ?? [];
    if (name) declarations.push({ name, value, line, within: [...open] });
    if (match[2] === "}") open.pop();
  }
  return { declarations, blocks };
}

function strayValue({ name, value, within }) {
  const typed = value.replace(/"[^"]*"|'[^']*'|url\([^)]*\)|--[\w-]+/g, "");
  return typed.match(LENGTH_OR_TIME)?.[0]
    ?? typed.match(FUNCTION)?.[0]
    ?? (COLOR_PROPERTY.test(name) ? typed.match(NAMED_COLOR)?.[0] : undefined)
    ?? (COLOR_PROPERTY.test(name) && !within.some((p) => p.includes("forced-colors")) ? typed.match(SYSTEM_COLOR)?.[0] : undefined)
    ?? (TYPE_PROPERTY.test(name) && typed.trim() !== "0" ? typed.match(/[\d.]+%?/)?.[0] : undefined)
    ?? (/^font(-weight)?$/.test(name) ? typed.match(WEIGHT_WORD)?.[0] : undefined)
    ?? (name === "font" ? typed.match(/\/\s*([\d.]+)/)?.[1] ?? typed.match(/(?<![\w.])\d{1,4}(?![\w.%])/)?.[0] : undefined);
}

function prefixesFor(file, sheets) {
  const nameOf = (f) => f.match(NAMED_FOR_FILE)?.[1];
  const firstWord = (f) => nameOf(f)?.split("-")[0];
  const name = nameOf(file);
  if (!name) return [];
  const sharesFirstWord = [...sheets.keys()].some((f) => f !== file && firstWord(f) === firstWord(file));
  return [...new Set([name, sharesFirstWord ? name : firstWord(file)])].map((word) => `--${word}-`);
}

export function tokenProblems(files) {
  const problems = [];
  const sources = Object.entries(files).filter(([file]) => !KEEP_OWN_VALUES.some((path) => path.test(file)));
  const sheets = new Map(sources.filter(([file]) => file.endsWith(".css")).map(([file, css]) => [file, readCss(css)]));

  const namesIn = (wanted) => new Set([...sheets].filter(([file]) => wanted(file))
    .flatMap(([, css]) => css.declarations.filter((d) => d.name.startsWith("--")).map((d) => d.name)));
  const primitive = namesIn((file) => file === PRIMITIVE);
  const semantic = namesIn((file) => file.startsWith(TOKENS) && file !== PRIMITIVE);
  const component = namesIn((file) => !file.startsWith(TOKENS));
  const familyOf = (name) => name.split("-")[2];
  const families = new Set([...primitive, ...semantic, ...component].map(familyOf));

  for (const [file, { declarations, blocks }] of sheets) {
    const inTokens = file.startsWith(TOKENS);
    const own = namesIn((f) => f === file);
    const prefixes = prefixesFor(file, sheets);

    for (const { name, value, line, within } of declarations) {
      const fail = (reason) => problems.push(`${file}:${line}: ${reason}`);
      for (const [used] of value.matchAll(/(?<![\w-])--[\w-]+/g)) {
        if (primitive.has(used)) {
          if (file !== PRIMITIVE && file !== SEMANTIC) fail(`${used} is tier 1, which only semantic.css may read`);
        } else if (semantic.has(used) || own.has(used)) continue;
        else if (component.has(used)) fail(`${used} belongs to another component`);
        else fail(`${used} does not exist`);
      }
      if (inTokens || within.includes("@font-face")) continue;
      if (name.startsWith("--")) {
        if (semantic.has(name) || primitive.has(name)) fail(`${name} may only be set in ${TOKENS}`);
        else if (prefixes.length && !prefixes.some((prefix) => name.startsWith(prefix))) fail(`${name} is not named for this file (start it with ${prefixes.join(" or ")})`);
        continue;
      }
      const stray = strayValue({ name, value, within });
      if (stray) fail(`typed value ${stray} in "${name}: ${value}" (use a token, or name the exception --{component}-{property} in this file)`);
    }

    for (const { prelude, line } of blocks)
      if (/^@(media|container)\b/.test(prelude))
        for (const [size] of prelude.matchAll(LENGTH_OR_TIME))
          if (!Object.values(QUERIES).includes(size))
            problems.push(`${file}:${line}: ${size} is not an allowed query (${Object.entries(QUERIES).map((q) => q.join(" ")).join(", ")})`);
  }

  for (const [file, text] of sources) {
    if (!/\.(astro|mdx|[jt]s|mjs)$/.test(file)) continue;
    const at = (index) => `${file}:${text.slice(0, index).split("\n").length}`;
    for (const { index, 1: inVar, 2: name } of text.matchAll(/(var\(\s*)?(?<![\w!-])(--[a-z][\da-z]*(?:-[\da-z]+)+)/g))
      if (primitive.has(name)) problems.push(`${at(index)}: ${name} is tier 1, which only semantic.css may read`);
      else if (!semantic.has(name) && !component.has(name) && (inVar || families.has(familyOf(name)))) problems.push(`${at(index)}: ${name} does not exist`);
    if (!/\.(astro|mdx)$/.test(file)) continue;
    for (const match of text.matchAll(/<style\b/g))
      problems.push(`${at(match.index)}: styles in a component file (import a CSS file, so no generated attributes reach the HTML)`);
    for (const match of text.matchAll(/\s(fill|stroke|stop-color|flood-color)="([^"]*)"/g)) {
      const stray = strayValue({ name: match[1], value: match[2], within: [] });
      if (stray) problems.push(`${at(match.index + 1)}: typed value ${stray} in ${match[0].trim()} (set it in a CSS file, from a token)`);
    }
    for (const match of text.matchAll(/\sstyle=(?:"([^"]*)"|\{`([^`]*)`\}|)/g))
      for (const style of (match[1] ?? match[2] ?? "?").split(";").filter((s) => s.trim())) {
        const name = style.match(/^\s*(--[\w-]+)\s*:/)?.[1];
        if (!name) problems.push(`${at(match.index + 1)}: inline style may only set custom properties`);
        else if (semantic.has(name)) problems.push(`${at(match.index + 1)}: ${name} may only be set in ${TOKENS}`);
        else if (!component.has(name)) problems.push(`${at(match.index + 1)}: ${name} does not exist`);
      }
  }

  for (const [file, css] of sources)
    if (file.startsWith(COMPONENTS) && !css.startsWith(LAYERS))
      problems.push(`${file}:1: starts without ${LAYERS} (a page that loads this file first would let the reset win over it)`);

  return [...new Set(problems)];
}

export function readSources(root) {
  const files = readdirSync(path.join(root, "src"), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && (/\.(css|astro|mdx|[jt]s|mjs)$/.test(e.name) || (e.name.endsWith(".html") && e.parentPath.endsWith("small-things/code"))))
    .map((e) => path.join(e.parentPath, e.name));
  return Object.fromEntries(files.map((f) => [path.relative(root, f).split(path.sep).join("/"), readFileSync(f, "utf8")]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = tokenProblems(readSources(fileURLToPath(new URL("..", import.meta.url))));
  if (problems.length) {
    console.error(`token check failed, ${problems.length} problem(s):\n${problems.map((p) => `  ${p}`).join("\n")}`);
    process.exitCode = 1;
  } else console.log("token check passed");
}
