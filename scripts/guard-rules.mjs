import { readdirSync, readFileSync } from "node:fs";

const WALL = ["lamp-in-browser", "foot-in-browser", "materials-in-browser", "plateau-in-browser", "tile-picture-in-browser", "tiles-whole-in-browser", "parallax-in-browser", "wall-opens-in-browser", "wall-shows-in-browser", "last-tile-in-browser", "move-in-browser", "pages-in-browser"];
const PAGES = ["check-pages", "words-whole-in-browser", "pages-in-browser", "addresses"];
const COMPANY = ["company-in-browser", "address-bar-in-browser", "move-in-browser", "load-ahead", "pages-in-browser", "check-pages"];
const TABLE = ["table-in-browser", "foot-in-browser", "focus-in-browser", "labs-index"];
const EXHIBITS = ["frame-fit-in-browser", "humu-headings-in-browser", "exhibits-in-browser", "hotspots", "hotspots-tab", "hotspots-phone", "scroll", "scroll-used"];
const LCARS = ["lcars-list", "lcars-measures", "resume-lcars"];

function thingsWith(part) {
  const code = new URL("../src/small-things/code/", import.meta.url);
  const users = readdirSync(code).filter((file) => readFileSync(new URL(file, code), "utf8").includes(`// shared: ${part}.js`));
  return users.length ? `(${users.map((file) => file.replace(".html", "")).join("|")}|^a )` : undefined;
}

export const NOTHING = [], EVERYTHING = "everything";

/**
 * Which browser tests a changed file needs. The first rule that knows the file wins.
 * A file that no rule knows gets every test, so a new folder is never forgotten.
 */
export const RULES = [
  [/^(?:docs|\.rulesync|\.claude|\.agents|\.github|labs\/live-chat)\/|^[^/]+\.(?:md|jsonc)$|^LICENSE$|^\.githooks\/|^\.gitignore$/, NOTHING],
  [/^scripts\/(hotspots|scroll)\.mjs$/, EXHIBITS],
  [/^public\/design-system\//, ["design-tokens-in-browser", "addresses"]],
  [/^public\/(?:resume\.pdf|share\.jpg)$|^src\/data\/(?:share-picture|resume-printed)\.json$/, ["check-pages"]],

  [/^(?:package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|astro\.config\.mjs|tsconfig\.json|\.nvmrc|src\/content\.config\.ts|src\/env\.d\.ts)$|^src\/assets\/fonts\//, EVERYTHING],
  [/^src\/styles\/(?:thejase\/|layers\.css|materials\/|aspects\/)|^src\/scripts\/materials\/|^src\/components\/(?:SiteHead|SiteMenu|Masthead|Page|Footer)\.astro$|^src\/styles\/page\.css$/, EVERYTHING],
  [/^scripts\/(?:in-browser|serve|guard|guard-rules|browser-part)\.mjs$/, EVERYTHING],

  [/^scripts\/(?:aspect-support|css-inventory|lamp-cost)\.mjs$/, NOTHING],
  [/^scripts\/move-(?:parts|way)\.mjs$/, ["move-in-browser"]],
  [/^scripts\/frame-fit\.mjs$/, ["frame-fit-in-browser"]],
  [/^scripts\/(?:css-value|design-tokens)\.mjs$|^src\/pages\/design-system\/(?:tokens|DESIGN)\./, ["design-tokens-in-browser", "check-pages", "addresses"]],
  [/^scripts\/(?:figma-file\/|make-figma-file\.mjs$|design-md(?:\/|\.mjs$))/, NOTHING],
  [/^scripts\/(?:make-cloth|cloth\/weave)\.mjs$|^src\/(?:light\/|site\/ink\.ts$)/, ["printed-ink-in-browser", "check-pages"]],
  [/^scripts\/light-model\.mjs$/, ["dome-in-browser"]],
  [/^scripts\/headings-code\.mjs$/, ["headings-in-browser"]],
  [/^scripts\/tile-(?:pieces|sheet)\.mjs$/, ["tile-picture-in-browser", "tiles-whole-in-browser"]],
  [/^src\/content\/design-system\//, ["check-pages"]],
  [/^src\/content\/labels\.json$/, ["check-pages", "words-whole-in-browser", "table-in-browser", "labs-index", "last-tile-in-browser"]],
  [/^src\/(?:content\/controls\.json|site\/controls\.ts|scripts\/look(?:-first)?\.js|pages\/look\.js\.ts|components\/(?:SiteControls|ControlPanel)\.astro)$/, ["controls-in-browser", ...PAGES]],
  [/^src\/content\//, [...PAGES, "company-in-browser", "wall-shows-in-browser"]],

  [/^src\/small-things\/code\/([\w-]+)\.html$/, ([, slug]) => [{ file: "small-things", names: `(${slug}|^a )` }, `${slug}-in-browser`, ...TABLE, ...(slug === "lcars" ? LCARS : [])]],
  [/^src\/styles\/lcars\.css$|resume-lcars/, [...LCARS, { file: "small-things", names: "lcars" }]],
  [/^src\/small-things\/shared\/([\w-]+)\.js$/, ([, part]) => [{ file: "small-things", names: thingsWith(part) }, ...TABLE, "check-pages"]],
  [/^src\/small-things\//, ["small-things", ...TABLE, "check-pages"]],
  [/^src\/components\/Lesson\.astro$|^src\/content\/raised-button\//, ["raised-button-in-browser", "labs-index", "check-pages", "words-whole-in-browser"]],
  [/^src\/(?:components\/table|scripts\/table)\/|^src\/pages\/labs\//, [...TABLE, { file: "small-things", names: "^a " }, "pages-in-browser", "check-pages", "words-whole-in-browser"]],

  [/^src\/exhibits\/clover-health\//, ["clover-health-in-browser", "clover-plans-in-browser", "clover-menu-in-browser", "clover-finders-in-browser", ...EXHIBITS]],
  [/^src\/exhibits\/pagerduty\//, ["pagerduty-in-browser", ...EXHIBITS]],
  [/^src\/exhibits\/travel-channel\//, ["travel-channel-in-browser", ...EXHIBITS]],
  [/^src\/exhibits\/hgtv\/home-page\//, ["hgtv-home-in-browser", ...EXHIBITS]],
  [/^src\/exhibits\/(?:hgtv|diy-network)\//, ["hgtv-diy-in-browser", ...EXHIBITS]],
  [/^src\/exhibits\/kickstarter\//, ["kickstarter-in-browser", ...EXHIBITS]],
  [/^src\/exhibits\//, EXHIBITS],
  [/^src\/scripts\/(?:address-bar|hotspots|play|story|sound|wheel|scroll)[\w-]*\.js$/, [...EXHIBITS, "company-in-browser"]],

  [/^src\/(?:components\/wall|wall)\/|^src\/pages\/index\.astro$|^src\/styles\/wall\.css$|^src\/scripts\/(?:tile|tilt|shows|levels|lean|wall|last-tile|sides)\.js$/, WALL],
  [/^src\/(?:components\/ContactForm\.astro|scripts\/contact\.js|site\/contact\.ts|styles\/contact\.css|pages\/contact\/)|^api\/contact\.ts$/, ["contact-in-browser", "last-tile-in-browser", "check-pages", "design-tokens-in-browser"]],
  [/^api\//, TABLE],
  [/^src\/scripts\/(?:move|walk|order|header|hold|turn)\.js$|^src\/styles\/page\//, ["walk", ...COMPANY, "wall-opens-in-browser"]],
  [/^src\/components\/LoadAhead\.astro$|^src\/scripts\/(?:address|company|early|when-shown)\.js$/, ["load-ahead-webkit-in-browser", ...COMPANY]],
  [/^src\/components\/(?:Button|Breadcrumb|Pager|PageMeta|Strip)\.astro$/, [...PAGES, "company-in-browser", "buttons-in-browser", "light-in-browser", "dome-in-browser"]],
  [/^src\/components\/FilmPlayer\.astro$|^src\/scripts\/(?:small-thing|copy-code)\.js$/, [{ file: "small-things", names: "(film-player|^a )" }, "labs-index", "check-pages"]],
  [/^src\/(?:components\/company\/|pages\/\[company\]\.astro|site\/)|^src\/styles\/company\.css$/, COMPANY],
  [/^src\/site\/code-ink\.ts$/, ["raised-button-in-browser", "dev-lesson-in-browser", "labs-index", "pages-in-browser"]],
  [/^src\/dev\/raised-button\/|^scripts\/dev-server\.mjs$/, ["dev-lesson-in-browser"]],
  [/^src\/dev\/|^src\/(?:components|pages)\/design-system\/|^src\/design-system\/|^src\/pages\/design-system/, ["check-pages", "pages-in-browser"]],
  [/^src\/pages\//, PAGES],
  [/^vercel\.json$/, ["addresses"]],

  [/^(?:public|src\/assets)\//, ["check-pages", "pages-in-browser", "page-loads-in-browser"]],

  [/^scripts\/(?:speed-on-call|timed-files)\.mjs$/, ["parallax-in-browser", "move-in-browser", "raised-button-in-browser", "dev-lesson-in-browser"]],
  [/^scripts\/page-loads\.mjs$/, ["page-loads-in-browser"]],
  [/^scripts\/empty-bands\.mjs$/, ["labs-index"]],
  [/^scripts\/([\w-]+)\.test\.mjs$/, ([, name]) => [name]],
  [/^scripts\/(?:read-css|check[\w-]*|print-resume|share-picture|record-accessibility|private-page|printed-logos|small-thing-files|dev-pages|page-weights)\.mjs$|^scripts\/(?:audit|weather)\/|^scripts\/(?:browser-seconds|page-weights)\.json$/, NOTHING],
];

/** The browser tests for these files. `tests` maps a file to the pattern of its tests, or to undefined for all of them. */
export function testsFor(files, all) {
  const chosen = new Map(), unsure = [];
  let isEverything = false;
  for (const file of files) {
    const [rule, needs] = RULES.find(([known]) => known.test(file)) ?? [];
    if (!needs) unsure.push(file);
    if (!needs || needs === EVERYTHING) { isEverything = true; continue; }
    for (const need of typeof needs === "function" ? needs(file.match(rule)) : needs) {
      const { file: name, names } = typeof need === "string" ? { file: need } : need;
      if (!all.includes(name)) continue;
      if (!chosen.has(name)) chosen.set(name, names);
      else if (chosen.get(name) !== names) chosen.set(name, names && chosen.get(name) ? `${chosen.get(name)}|${names}` : undefined);
    }
  }
  return { tests: isEverything ? new Map(all.map((name) => [name, undefined])) : chosen, unsure, isEverything };
}
