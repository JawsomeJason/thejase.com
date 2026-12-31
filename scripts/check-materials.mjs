import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readSources } from "./read-css.mjs";

const COMPANY = /^src\/(?:exhibits\/|components\/company\/Play\.astro$)/;
const MATERIAL = /^src\/(?:styles\/aspects|(?:styles|scripts)\/materials)\//;

const soft = (value) => value.split(/,(?![^(]*\))/).some((one) => {
  const lengths = one.replace(/\w+\([^)]*\)|#\w+|\b(?:inset|none)\b/g, (found) => (/^(?:calc|max|min|clamp)\(|^var\(--[\w-]*(?:blur|soft|size|spacing|radius|wide)/.test(found) ? "9px" : " ")).match(/-?[\d.]+(?:px|r?em|%)?(?=\s|$)/g) ?? [];
  return lengths.length > 2 && parseFloat(lengths[2]) !== 0;
});

const RULES = [
  { finds: /\.style\.(?:boxShadow|filter)\b/g, use: 'the class "formed", and --thejase-formed-height for how far it stands out' },
  { finds: /(?<![\w-])box-shadow:\s*var\(--_[\w-]+\)/g, use: 'the class "formed", and --thejase-formed-height for how far it stands out' },
  { finds: /(?<![\w-])perspective(?:\(|:)/g, use: 'the class "parallax", and --thejase-parallax-level for each layer' },
  { finds: /box-shadow:\s*([^;}]+)/g, when: ([, value]) => soft(value), use: 'the class "formed", and --thejase-formed-height for how far it stands out' },
  { finds: /\b(?:drop-shadow\([^)]*\)|text-shadow:\s*(?!none)[^;}]+)/g, use: 'the class "formed", and --thejase-formed-height for how far it stands out' },
  { finds: /(?:longer hue|(?:-webkit-)?background-clip:\s*text)/g, use: 'the class "foiled", or "hologram" for a black word' },
  { finds: /setProperty\(\s*["'`]--(?:thejase-light-|_light)[\w-]*/g, use: "the one lamp of src/scripts/materials/lamp.js, and read --thejase-light-azimuth, -x and -y" },
];

const lineOf = (text, index) => text.slice(0, index).split("\n").length;

export function materialProblems(files) {
  return Object.entries(files)
    .filter(([file]) => !COMPANY.test(file) && !MATERIAL.test(file) && /\.(?:css|astro|[jt]s)$/.test(file))
    .flatMap(([file, text]) => {
      const code = text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
      return RULES.flatMap(({ finds, when = () => true, use }) => [...code.matchAll(finds)].filter(when).map((match) => `${file}:${lineOf(code, match.index)}: ${match[0].trim().slice(0, 60)} is a recipe of a material. Use ${use}`));
    });
}

/** A tile has one logo. Its picture shows and hides its own only with the value that the tile sets where the foil logo stands. */
const OWN_LOGO = /^var\(--thejase-tile-own-logo, ?[\w-]+\)$/;
export function logoProblems(files) {
  const problems = [];
  const sheets = Object.keys(files).filter((file) => /^src\/exhibits\/[^/]+\/home-page\/sheet\.css$/.test(file));
  for (const file of sheets) {
    const folder = file.slice(0, -"sheet.css".length);
    const page = Object.entries(files).filter(([name]) => name.startsWith(folder) && /\.(?:html|astro|js)$/.test(name)).map(([, text]) => text).join("\n");
    const code = files[file].replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
    const at = (index) => `${file}:${lineOf(code, index)}`;
    const names = [...page.matchAll(/class="([^"]*)"/g)].flatMap(([, value]) => value.split(/\s+/)).filter((name) => /logo|mark$/i.test(name));
    if (!names.includes("logo")) problems.push(`${file}: the picture has no part with the class "logo"`);
    for (const name of new Set(names)) if (name !== "logo" && name !== "mark") problems.push(`${file}: "${name}" looks like a second logo, so give it the class "logo"`);
    if (![...code.matchAll(/\.logo\s*\{[^{}]*?display:\s*([^;}]+)/g)].some(([, value]) => OWN_LOGO.test(value.trim()))) problems.push(`${file}: .logo needs display: var(--thejase-tile-own-logo, block)`);
    for (const { index, 0: rule } of code.matchAll(/[^{};]*\.(?:logo|mark)\s*\{[^{}]*\}/g))
      for (const [, value] of rule.matchAll(/[{;\s]display:\s*([^;}]+)/g)) if (value.trim() !== "none" && !OWN_LOGO.test(value.trim())) problems.push(`${at(index + rule.search(/\S/))}: ${value.trim()} shows a logo that the tile has hidden, so write var(--thejase-tile-own-logo, ${value.trim()})`);
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const files = readSources(root);
  const pages = Object.fromEntries(globSync("src/exhibits/*/home-page/markup.html", { cwd: root }).map((file) => [file, readFileSync(`${root}/${file}`, "utf8")]));
  const problems = [...materialProblems(files), ...logoProblems({ ...files, ...pages })];
  if (problems.length) {
    console.error(`material check failed, ${problems.length} problem(s):\n${problems.map((p) => `  ${p}`).join("\n")}`);
    process.exitCode = 1;
  } else console.log("material check passed");
}
