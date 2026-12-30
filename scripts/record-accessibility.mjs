import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import axe from "axe-core";
import { chromium } from "playwright";
import { auditPage } from "./audit/audit.mjs";
import { serve } from "./serve.mjs";
import { hashOf } from "./check.mjs";

const PAGES = [{ name: "Home page", route: "/" }, { name: "This page", route: "/accessibility/" }, { name: "Resume", route: "/resume/" }];
const CHECKS = ["axe", "keyboard", "no JavaScript", "reduced motion", "layout"];
const ACCEPTED = [
  { topic: "layout", message: /^text is cut off/, target: /^a > span "Kickstarter"$/, reason: "the name stands in a closed strip that opens for a pointer and for the keyboard" },
  { topic: "layout", message: /^text is cut off, perhaps on purpose$/, target: /^figcaption > b "/, reason: "a small film does not show its title, and the name of its play button contains it" },
  { topic: "axe", message: /^video-caption:/, target: /^video\[src\$="marble\./, reason: "the film has no sound, and the words after its title say what it shows" },
  { topic: "contrast", message: /pattern-filled text/, target: /^h1 > em$/, reason: "materials-in-browser.test.mjs measures each part of the foil word at 3 to 1 or more, and the word is large" },
  { topic: "no JavaScript", message: /do nothing/, target: /^(button\.foil-card\S*|div\.corner > div > input|input\.lcars-title|ul\.lcars-lines\S* > li\S* > input\S*)$/, reason: "the results page says that the foil and the tag stand still without JavaScript, and that the list on the panel does not count or keep its lines" },
  { topic: "no JavaScript", message: /main text is missing: "02", "03"$/, target: /^label\.lcars-label\S* > small\.lcars-code$/, reason: "the results page says that the list does not count its lines without JavaScript" },
];
const MOST_AUDITS = 3;
const KINDS = {
  link: "Link", button: "Button", radio: "Radio button", switch: "Switch", checkbox: "Checkbox", slider: "Slider",
  textbox: "Text field", combobox: "Menu", DisclosureTriangle: "Disclosure", region: "Text that scrolls",
};

const isAccepted = ({ topic, message, targets }) =>
  ACCEPTED.some((a) => a.topic === topic && a.message.test(message) && targets.length > 0 && targets.every((t) => a.target.test(t)));

export function recordOf(pages, about) {
  const setups = [...new Set(pages.flatMap(({ measures }) => Object.keys(measures.axe)))];
  const colored = setups.filter((setup) => !setup.startsWith("forced"));
  const unproven = pages.flatMap(({ name, findings, measures }) => [
    ...findings.filter((f) => !isAccepted(f)).map((f) => [name, f.topic, f.message, ...f.targets].join(": ")),
    ...setups.filter((setup) => measures.axe[setup] !== 0).map((setup) => `${name}: axe: ${measures.axe[setup] ?? "no"} violations counted at ${setup}`),
    ...colored.filter((setup) => typeof measures.contrast[setup]?.lowest !== "number").map((setup) => `${name}: contrast: no text measured at ${setup}`),
  ]);
  if (unproven.length) throw new Error(`the results page would claim more than this audit shows:\n  ${unproven.join("\n  ")}`);
  const [home] = pages;
  const { mainCharacters, lostCharacters } = home.measures.noScript;
  return {
    ...about,
    pages: pages.map(({ name }) => name),
    setups: setups.map((setup) => ({ setup, violations: pages.map(({ measures }) => measures.axe[setup]) })),
    lowestContrast: Math.min(...pages.flatMap(({ measures }) => colored.map((setup) => measures.contrast[setup].lowest))),
    hiddenWithoutScript: Math.round((lostCharacters / mainCharacters) * 100),
    stops: home.measures.keyboard["1280"].map(({ name, role }) => {
      if (!Object.hasOwn(KINDS, role)) throw new Error(`no word for the role "${role}" of "${name}", add it to KINDS`);
      return { name, kind: KINDS[role] };
    }),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const dist = path.join(root, "dist");
  const build = () => {
    if (spawnSync(process.execPath, ["node_modules/astro/bin/astro.mjs", "build"], { cwd: root, stdio: "inherit" }).status !== 0) throw new Error("astro build failed");
  };
  const hashPages = () => Object.fromEntries(PAGES.map(({ route }) => [route, hashOf(path.join(dist, route, "index.html"))]));
  const browser = await chromium.launch();
  const audit = async () => {
    const site = await serve(dist);
    const pages = await Promise.all(PAGES.map(({ name, route }, i) =>
      auditPage(browser, { url: site.origin + route, name }, path.join(tmpdir(), "record-accessibility", String(i)), CHECKS)));
    site.close();
    return pages;
  };
  try {
    build();
    let hashes;
    for (let audits = 0; !isDeepStrictEqual(hashes, hashPages()); audits++) {
      if (audits === MOST_AUDITS) throw new Error(`the pages still change after ${MOST_AUDITS} audits`);
      hashes = hashPages();
      const about = { date: new Date().toLocaleDateString("sv"), browser: `Chromium ${browser.version().split(".")[0]}`, axe: axe.version, hashes };
      writeFileSync(path.join(root, "src/data/accessibility.json"), `${JSON.stringify(recordOf(await audit(), about), null, 2)}\n`);
      build();
    }
  } finally {
    await browser.close();
  }
}
