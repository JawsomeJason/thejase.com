import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants } from "node:zlib";
import { factProblems, readFacts } from "./check-facts.mjs";
import { htmlProblems, withoutExhibits } from "./check-html.mjs";
import { systemFiles, systemProblems, unusedParts } from "./check-design-system.mjs";
import { fontProblems, readFonts, siteFontsInExhibits } from "./check-fonts.mjs";
import { nameProblems } from "./check-names.mjs";
import { windowProblems } from "./check-windows.mjs";
import { stateProblems, UNFINISHED } from "./check-states.mjs";
import { stepProblems } from "./check-steps.mjs";
import { lookAtPages, NOT_SEEN } from "./check-pages.mjs";
import { readSources } from "./read-css.mjs";
import { readPieces, unusedCss } from "./check-unused-css.mjs";
import { pictureProblems } from "./share-picture.mjs";
import { loadsOfPages } from "./page-loads.mjs";
import { overLine, readWeights } from "./page-weights.mjs";
import { printProblems } from "./printed-logos.mjs";

export const BEFORE_PAINT_GOAL_KIB = 95;
const TILES_IN_FIRST_PHONE_WINDOW = 5;

const SITE = "https://thejase.com";
/** The highest level needs a minute for all pages, and this one a second. It weighs a page about a tenth heavier. */
const QUICK = { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } };
const LOCKFILES = ["pnpm-lock.yaml", "yarn.lock", "package-lock.json", "npm-shrinkwrap.json", "bun.lock", "bun.lockb"];
const ROOT_FILES = [
  ".gitignore", ".nvmrc", "AGENTS.md", "CLAUDE.md", "CONTEXT.md", "DESIGN.md", "LICENSE", "README.md", "THIRD-PARTY.md",
  "astro.config.mjs", "package.json", "pnpm-workspace.yaml", "rulesync.jsonc", "tsconfig.json", "vercel.json",
];

export function repoProblems(tracked) {
  const root = tracked.filter((f) => !f.includes("/"));
  const locks = root.filter((f) => LOCKFILES.includes(f));
  const problems = locks.length > 1 ? [`repo: more than one tracked lockfile: ${locks.join(", ")}`] : [];
  for (const f of root)
    if (!ROOT_FILES.includes(f) && !LOCKFILES.includes(f))
      problems.push(`repo: stray tracked root file: ${f} (delete it, or add it to ROOT_FILES in scripts/check.mjs)`);
  return problems;
}

const ATTRS = `(?:"[^"]*"|'[^']*'|[^'">])*`;
const TOKEN = new RegExp(
  `<!--[\\s\\S]*?-->|<(script|style|title)\\b(${ATTRS})>([\\s\\S]*?)</\\1\\s*>|<([a-zA-Z][\\w:-]*)(${ATTRS})>`,
  "g",
);
const decode = (s) =>
  s.replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");

// shortcut: regex tag scan instead of a parser dependency, swap in a parser if a page is ever hand-written.
function scanTags(html) {
  return [...html.matchAll(TOKEN)].flatMap((m) => {
    const name = (m[1] ?? m[4])?.toLowerCase();
    if (!name) return [];
    const attrs = {};
    for (const a of (m[2] ?? m[5]).matchAll(/([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g))
      attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? "");
    return [{ name, attrs, text: m[3] ?? "" }];
  });
}

const srcsetUrls = (value = "") => [...value.matchAll(/[\s,]*(\S*[^\s,])(?:\s+[^,]+)?/g)].map((m) => m[1]);
const cssUrls = (css) => [...css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]+))\s*\)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
const jsImports = (js) => [...js.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["'](\.{0,2}\/[^"']+)["']/g)].map((m) => m[1]);

const FONT_FACE = /@font-face\s*\{[^}]*\}/g;

// https://www.w3.org/TR/css-fonts-4/#unicode-range-desc
function inRange(face, chars) {
  const range = face.match(/unicode-range:\s*([^;}]+)/i)?.[1];
  if (!range) return true;
  const spans = range.split(",").map((r) => {
    const [lo, hi] = r.trim().slice(2).split("-");
    return [parseInt(lo.replaceAll("?", "0"), 16), parseInt(hi ?? lo.replaceAll("?", "F"), 16)];
  });
  return chars.some((c) => spans.some(([lo, hi]) => c >= lo && c <= hi));
}

const FRAME_WITHOUT_H1 = /^design-system\/frames\//;

/** The pages that went live with the wall. Older pages keep the HTML they have. */
const NEW_PAGES = ["index", "404", "resume/index", "contact/index", "contact/sent/index", "contact/not-sent/index"];
const isNewPage = (file, companies) => [...NEW_PAGES, ...companies.map((company) => `${company}/index`)].includes(file.replace(/\.html$/, ""));

export async function newPageProblems(dist, companies) {
  const files = readdirSync(dist, { recursive: true }).map((file) => file.split(path.sep).join("/")).filter((file) => isNewPage(file, companies));
  const found = await Promise.all(files.map(async (file) => {
    const html = readFileSync(path.join(dist, file), "utf8");
    return [...(await htmlProblems(html))].map((problem) => `/${file.replace(/\/?index\.html$/, "")}: ${problem}`);
  }));
  const missing = ["index.html", ...companies.map((company) => `${company}/index.html`)].filter((file) => !files.includes(file));
  return [...missing.map((file) => `/${file}: was not built`), ...found.flat()];
}

export function beforePaint(html) {
  const [, id] = html.match(/<link rel="expect" href="#([\w-]+)"[^>]*media="\(width (?:<|&lt;)= \d+px\)"/) ?? html.match(/<link rel="expect" href="#([\w-]+)"/) ?? [];
  if (!id) return;
  const { index, 1: name } = html.match(new RegExp(`<([\\w-]+)(?=\\s)[^>]*\\sid="?${id}(?=["\\s>])`)) ?? {};
  if (!name) return html;
  // An exhibit may leave out its closing tags, so it is blank here.
  const outline = html.slice(index).replace(/<template[\s\S]*?<\/template>/g, (exhibit) => " ".repeat(exhibit.length));
  let depth = 0;
  for (const tag of outline.matchAll(new RegExp(`<(/?)${name}(?=[\\s>])[^>]*>`, "g"))) {
    depth += tag[1] ? -1 : 1;
    if (!depth) return html.slice(0, index + tag.index + tag[0].length);
  }
  return html;
}

/**
 * `loads` is what a phone loaded of each page (page-loads.mjs). A file that only stands in the page or its CSS weighs nothing for a reader, so it does not count.
 * A page with a line in `phoneLines` is held to all that the phone loaded. The other lines are older and hold only the files that the page names.
 */
export function siteProblems(dist, lines = {}, { loads, phoneLines = {}, byHand } = {}) {
  const problems = [];
  const warnings = [];
  const weights = {};
  const files = new Set(readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.relative(dist, path.join(e.parentPath, e.name)).split(path.sep).join("/")));
  const pages = new Map(
    [...files].filter((f) => f.endsWith(".html")).map((f) => [f, scanTags(withoutExhibits(readFileSync(path.join(dist, f), "utf8")))]),
  );

  const lookup = (ref, base) => {
    let url, rel, hash;
    try {
      url = new URL(ref, new URL(base, SITE));
      rel = decodeURIComponent(url.pathname).replace(/^\/|\/$/g, "");
      hash = decodeURIComponent(url.hash.slice(1));
    } catch {
      return { missing: true };
    }
    if (!/^https?:$/.test(url.protocol) || url.host !== new URL(SITE).host) return { external: true };
    const file = [rel, path.posix.join(rel, "index.html")].find((f) => files.has(f));
    return file ? { file, hash } : { missing: true };
  };
  const size = (buffer) => Math.min(buffer.length, brotliCompressSync(buffer, QUICK).length);

  for (const [file, tags] of pages) {
    const route = `/${file.replace(/(^|\/)index\.html$/, "")}`;
    const fail = (reason) => problems.push(`${route}: ${reason}`);
    printProblems(readFileSync(path.join(dist, file), "utf8")).forEach(fail);
    const bodyAt = tags.findIndex((t) => t.name === "body");
    const head = tags.slice(0, bodyAt < 0 ? tags.length : bodyAt);
    const h1 = tags.filter((t) => t.name === "h1").length;
    if (h1 !== 1 && !FRAME_WITHOUT_H1.test(file)) fail(`${h1} h1 elements, expected 1`);
    if (!head.find((t) => t.name === "title")?.text.trim()) fail("missing <title>");
    if (!tags.find((t) => t.name === "html")?.attrs.lang) fail("missing lang on <html>");
    if (!tags.some((t) => t.name === "link" && t.attrs.rel === "canonical" && t.attrs.href)) fail("missing canonical link");
    for (const t of tags) if (t.name === "img" && t.attrs.alt === undefined) fail(`img without alt: ${t.attrs.src}`);

    const assets = { css: new Set(), js: new Set(), fonts: new Set(), images: new Set() };
    const styles = [];
    const scriptQueue = [];
    const checkRef = (ref, base = `/${file}`) => {
      if (!ref) return;
      const target = lookup(ref, base);
      if (target.missing) return void fail(`broken internal link: ${ref}`);
      const ids = pages.get(target.file);
      if (target.hash && target.hash !== "top" && ids &&
          !ids.some((t) => t.attrs.id === target.hash || (t.name === "a" && t.attrs.name === target.hash)))
        fail(`broken internal link, no such id: ${ref}`);
      return target.file;
    };
    const read = (f) => readFileSync(path.join(dist, f), "utf8");
    const load = (kind, ref, base) => {
      const found = checkRef(ref, base);
      if (!found || assets[kind].has(found)) return;
      assets[kind].add(found);
      if (kind === "js") scriptQueue.push([read(found), `/${found}`]);
    };

    for (const { name, attrs, text } of tags) {
      if (name === "a" || name === "area") checkRef(attrs.href);
      if (name === "img") {
        const found = [attrs.src, ...srcsetUrls(attrs.srcset)].map((url) => checkRef(url)).filter(Boolean);
        found.sort((a, b) => readFileSync(path.join(dist, b)).length - readFileSync(path.join(dist, a)).length);
        for (const picture of loads ? found : found.slice(0, 1)) assets.images.add(picture);
      }
      // shortcut: <picture><source> files are link-checked but not weighed, weigh them if a page uses <picture>.
      if (name === "source") for (const url of [attrs.src, ...srcsetUrls(attrs.srcset)]) checkRef(url);
      if (["video", "audio", "iframe"].includes(name)) checkRef(attrs.src);
      if (name === "script") {
        if (attrs.src) load("js", attrs.src);
        else scriptQueue.push([text, `/${file}`]);
      }
      if (name === "style") styles.push([text, `/${file}`]);
      if (attrs.style) styles.push([attrs.style, `/${file}`]);
      if (name === "link") {
        const rel = attrs.rel ?? "";
        if (rel === "stylesheet") load("css", attrs.href);
        else if (rel === "modulepreload") load("js", attrs.href);
        else if (rel === "preload" && attrs.as === "font") load("fonts", attrs.href);
        else if (rel.includes("icon")) load("images", attrs.href);
        else if (rel !== "canonical" && rel !== "preconnect") checkRef(attrs.href);
      }
    }

    for (const [js, base] of scriptQueue)
      for (const ref of jsImports(js)) load("js", ref, base);
    for (const f of assets.css) styles.push([readFileSync(path.join(dist, f), "utf8"), `/${f}`]);
    const chars = [...new Set(readFileSync(path.join(dist, file), "utf8"))].map((c) => c.codePointAt(0));
    const rules = styles.map(([css, base]) => [css.replace(FONT_FACE, ""), css.match(FONT_FACE) ?? [], base]);
    // https://www.w3.org/TR/css-fonts-4/#font-style-matching
    const italic = tags.some((t) => ["em", "i", "cite", "address"].includes(t.name)) ||
      rules.some(([css]) => /font-style:\s*italic/.test(css));
    for (const [css, faces, base] of rules) {
      for (const face of faces)
        if (inRange(face, chars) && (italic || !/font-style:\s*italic/.test(face)))
          for (const url of cssUrls(face)) load("fonts", url, base);
      for (const url of cssUrls(css))
        if (/\.(avif|gif|jpe?g|png|svg|webp)([?#]|$)/i.test(url)) load("images", url, base);
    }

    if (file === "index.html") {
      const all = readFileSync(path.join(dist, file), "utf8"), sent = beforePaint(all) ?? "";
      const tiles = sent.match(/<li class="tile /g)?.length ?? 0, kib = size(Buffer.from(sent)) / 1024;
      if (tiles > TILES_IN_FIRST_PHONE_WINDOW) fail(`a phone waits for ${tiles} tiles before it paints, and its first window shows ${TILES_IN_FIRST_PHONE_WINDOW}. See opensWith in src/components/SiteHead.astro`);
      const early = (all.slice(sent.length).match(/<li class="tile [\s\S]*<\/li>/)?.[0].match(/<img (?![^>]*\bloading="?lazy)[^>]*>/g) ?? []).length;
      if (early) fail(`${early} picture(s) in tiles below the first window of a phone load at once, and take the line from the first paint. See isLater in src/components/wall/Tile.astro`);
      if (kib > BEFORE_PAINT_GOAL_KIB) warnings.push(`${route}: a phone needs ${kib.toFixed(1)} KB of HTML before it paints, over the ${BEFORE_PAINT_GOAL_KIB} KB goal`);
    }

    const kib = (files) => Math.round([...files].reduce((sum, f) => sum + size(readFileSync(path.join(dist, f))), 0) / 102.4) / 10;
    const loaded = loads?.[file];
    if (loads && !loaded) warnings.push(`${route}: nobody weighed it, because it did not load in the browser`);
    else weights[route] = loaded && phoneLines[route] ? loaded.kib : { html: kib([file]), ...Object.fromEntries(Object.entries(assets).map(([kind, set]) => [kind, kib([...set].filter((one) => !loaded || loaded.files.has(one)))])) };
  }
  if (!pages.size) problems.push("dist: no HTML pages built");
  const lineOf = (route) => (loads && phoneLines[route]) || lines[route];
  const [over, ...others] = Object.entries(weights).map(([route, now]) => [route, lineOf(route) && overLine(now, lineOf(route), byHand?.[route])]).filter(([, message]) => message);
  if (over) warnings.push(`${over.join(": ")}${others.length ? `, and ${others.length} more page(s) are over their line` : ""}`);
  const added = Object.keys(weights).filter((route) => !lineOf(route));
  if (added.length) warnings.push(`${added.length} page(s) without a line for the weight, such as ${added[0]}. Run node scripts/page-weights.mjs`);
  return { problems: [...new Set(problems)], warnings, weights };
}

export function report(problems, warnings) {
  if (warnings.length)
    console.warn(`\nwarning, ${warnings.length} goal(s) missed:\n${warnings.map((w) => `  ${w}`).join("\n")}`);
  if (problems.length)
    console.error(`\ncheck failed, ${problems.length} problem(s):\n${problems.map((p) => `  ${p}`).join("\n")}`);
  else {
    const unseen = warnings.filter((warning) => warning.startsWith(NOT_SEEN) || warning.startsWith(UNFINISHED));
    console.log(unseen.length ? `\ncheck passed only in part: ${unseen.join(". ")}` : "\ncheck passed");
  }
  return problems.length ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  const facts = factProblems(await readFacts(root));
  const problems = [...facts.problems, ...repoProblems(tracked), ...nameProblems(readSources(root)).problems, ...windowProblems(readSources(root)), ...stepProblems(readSources(root)), ...fontProblems(readFonts(root)), ...siteFontsInExhibits(readSources(root)), ...systemProblems(systemFiles(root)), ...unusedParts(readSources(root)), ...unusedCss({ ...readSources(root), ...readPieces(root) }), ...pictureProblems()];
  const astro = (...args) => spawnSync(process.execPath, ["node_modules/astro/bin/astro.mjs", ...args], { cwd: root, stdio: "inherit" }).status === 0;
  if (!astro("check", "--minimumSeverity", "error")) problems.push("types: astro check failed (the errors are above)");
  let warnings = facts.warnings;
  if (!astro("build")) problems.push("build: astro build failed (run `pnpm install` if node_modules is missing)");
  else {
    const { namedByPage, loadedByPhone, setByHand } = readWeights();
    const seen = lookAtPages(path.join(root, "dist"));
    const states = await stateProblems(path.join(root, "dist"));
    const loads = await loadsOfPages(path.join(root, "dist"));   // after the others, because each of them has only so much time
    const site = siteProblems(path.join(root, "dist"), namedByPage, { loads, phoneLines: loadedByPhone, byHand: setByHand });
    const { brands } = JSON.parse(readFileSync(path.join(root, "src/content/deck.json"), "utf8"));
    problems.push(...(await newPageProblems(path.join(root, "dist"), brands)), ...site.problems, ...seen.problems, ...states.problems);
    warnings = [...warnings, ...seen.warnings, ...states.warnings, ...site.warnings];
  }

  process.exitCode = report(problems, warnings);
}
