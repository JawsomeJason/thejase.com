import { fileURLToPath } from "node:url";
import { readSources } from "./check-tokens.mjs";

const COMPANY = /^src\/(?:exhibits\/|components\/company\/Play\.astro$)/;
const MATERIAL = /^src\/(?:styles|scripts)\/materials\//;
/** These pieces take the classes on the branch of the small things. The list goes away when the branches meet. */
const OWED = /^src\/(?:components\/table\/|scripts\/(?:table\/|small-thing\.js)|small-things\/|pages\/labs\/)/;

const soft = (value) => value.split(/,(?![^(]*\))/).some((one) => {
  const lengths = one.replace(/\w+\([^)]*\)|#\w+|\b(?:inset|none)\b/g, (found) => (/^(?:calc|max|min|clamp)\(|^var\(--[\w-]*(?:blur|soft|size|spacing|radius|wide)/.test(found) ? "9px" : " ")).match(/-?[\d.]+(?:px|r?em|%)?(?=\s|$)/g) ?? [];
  return lengths.length > 2 && parseFloat(lengths[2]) !== 0;
});

const RULES = [
  { finds: /box-shadow:\s*([^;}]+)/g, when: ([, value]) => soft(value), use: 'the class "formed", and --thejase-formed-height for how far it stands out' },
  { finds: /\b(?:drop-shadow\([^)]*\)|text-shadow:\s*(?!none)[^;}]+)/g, use: 'the class "formed", and --thejase-formed-height for how far it stands out' },
  { finds: /(?:longer hue|(?:-webkit-)?background-clip:\s*text)/g, use: 'the class "foiled"' },
  { finds: /setProperty\(\s*["'`]--(?:thejase-light-|_light)[\w-]*/g, use: "turnLamp() of src/scripts/materials/light.js, and read --thejase-light-direction, -x and -y" },
];

const lineOf = (text, index) => text.slice(0, index).split("\n").length;

export function materialProblems(files) {
  return Object.entries(files)
    .filter(([file]) => !COMPANY.test(file) && !MATERIAL.test(file) && !OWED.test(file) && /\.(?:css|astro|[jt]s)$/.test(file))
    .flatMap(([file, text]) => {
      const code = text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "));
      return RULES.flatMap(({ finds, when = () => true, use }) => [...code.matchAll(finds)].filter(when).map((match) => `${file}:${lineOf(code, match.index)}: ${match[0].trim().slice(0, 60)} is a recipe of a material. Use ${use}`));
    });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = materialProblems(readSources(fileURLToPath(new URL("..", import.meta.url))));
  if (problems.length) {
    console.error(`material check failed, ${problems.length} problem(s):\n${problems.map((p) => `  ${p}`).join("\n")}`);
    process.exitCode = 1;
  } else console.log("material check passed");
}
