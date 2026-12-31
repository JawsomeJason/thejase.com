/**
 * A changed font may not carry a name that its license reserves, so no font file here has one. THIRD-PARTY.md lists every font.
 * Run: node scripts/check-fonts.mjs
 */
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { brotliDecompressSync } from "node:zlib";

const LIST = "THIRD-PARTY.md";
const NAME = 5, GLYF = 10, LOCA = 11, OWN_TAG = 63;

/** The names in a WOFF2 file by their number: 0 copyright, 1 family, 4 full name, 13 license, 16 typographic family. https://www.w3.org/TR/WOFF2/#table_dir_format */
export function fontNames(file) {
  if (file.toString("latin1", 0, 4) !== "wOF2") throw new Error("is no WOFF2 file");
  let at = 48;
  const size = () => {
    let value = 0, byte;
    do value = value * 128 + ((byte = file[at++]) & 127);
    while (byte & 128);
    return value;
  };
  let start = 0, table;
  for (let left = file.readUInt16BE(12); left > 0; left--) {
    const flags = file[at++], tag = flags & 63, version = flags >> 6;
    if (tag === OWN_TAG) at += 4;
    const original = size();
    const isTransformed = tag === GLYF || tag === LOCA ? version !== 3 : version !== 0;
    const length = isTransformed ? size() : original;
    if (tag === NAME) table = { start, length };
    start += length;
  }
  if (!table) throw new Error("has no names");
  const names = brotliDecompressSync(file.subarray(at, at + file.readUInt32BE(20))).subarray(table.start, table.start + table.length);
  const words = names.readUInt16BE(4), found = {};
  for (let i = 0; i < names.readUInt16BE(2); i++) {
    const [platform, , , id, length, offset] = Array.from({ length: 6 }, (_, k) => names.readUInt16BE(6 + i * 12 + k * 2));
    const text = names.subarray(words + offset, words + offset + length);
    found[id] = platform === 1 ? text.toString("latin1") : Buffer.from(text).swap16().toString("utf16le");
  }
  return found;
}

export const reservedNames = (text) =>
  [...text.matchAll(/Reserved Font Names?([^\n|]*)/gi)].flatMap(([, rest]) => [...rest.matchAll(/["'“‘<]\s*([^"'”’>]+?)\s*["'”’>]/g)].map(([, name]) => name));

const letters = (name) => name.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

export function fontProblems({ namesByFile, licenseTexts, list }) {
  const reserved = new Set([list, ...licenseTexts, ...Object.values(namesByFile).flatMap((names) => [names[0] ?? "", names[13] ?? ""])].flatMap(reservedNames));
  const listed = [...list.matchAll(/^\| ([^|,]+?)(?:, as "[^"]+")? \|/gm), ...list.matchAll(/, as "([^"]+)"/g)].map(([, name]) => letters(name));
  return Object.entries(namesByFile).flatMap(([file, names]) => {
    const family = names[16] ?? names[1] ?? "";
    const taken = [...reserved].find((name) => [1, 3, 4, 6, 16].some((id) => letters(names[id] ?? "").includes(letters(name))));
    return [
      ...(taken ? [`${file}: is called "${family}", and its license reserves "${taken}" for the whole font. Give the file another name, see src/assets/fonts/README.md`] : []),
      ...(listed.some((name) => letters(family).startsWith(name)) ? [] : [`${file}: ${LIST} has no line for "${family}". Add one with the copyright line of its license`]),
    ];
  });
}

const familiesOf = (css) => [...css.matchAll(/@font-face\s*{[^}]*?font-family:\s*["']?([^"';}]+)/g)].map(([, name]) => name);

export function siteFontsInExhibits(sources) {
  const inFolder = (folder) => Object.entries(sources).filter(([file]) => file.startsWith(folder) && file.endsWith(".css"));
  const site = inFolder("src/styles/").flatMap(([, css]) => familiesOf(css)), exhibits = inFolder("src/exhibits/");
  const own = new Set(exhibits.flatMap(([, css]) => familiesOf(css)));
  return exhibits.flatMap(([file, css]) => [...css.matchAll(/["']([^"',]+)["']\s*,\s*["']?([^"',;}]+)/g)]
    .filter(([, first, next]) => own.has(first) && site.includes(next.trim()))
    .map(([, first, next]) => `${file}: "${next.trim()}" after "${first}" is a font of the site. The home page holds back "${first}" at first, and a reader would load both. Name a font of the computer there`));
}

export function readFonts(root) {
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "--deduplicate"], { cwd: root, encoding: "utf8" }).split("\n");
  const read = (file) => readFileSync(path.join(root, file));
  const fonts = files.filter((file) => /\.(?:woff2?|[ot]tf)$/.test(file));
  return {
    namesByFile: Object.fromEntries(fonts.map((file) => {
      try {
        return [file, fontNames(read(file))];
      } catch (error) {
        throw new Error(`${file}: ${error.message}`);
      }
    })),
    licenseTexts: files.filter((file) => /OFL\.txt$/.test(file)).map((file) => read(file).toString()),
    list: read(LIST).toString(),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = fontProblems(readFonts(path.join(import.meta.dirname, "..")));
  if (problems.length) {
    console.error(`font check failed, ${problems.length} problem(s):\n${problems.map((line) => `  ${line}`).join("\n")}`);
    process.exitCode = 1;
  } else console.log("font check passed");
}
