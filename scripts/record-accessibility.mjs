import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import axe from "axe-core";
import { chromium } from "playwright";
import { auditPage } from "./audit/audit.mjs";
import { serve } from "./serve.mjs";

const PAGES = [{ name: "Home page", route: "/" }, { name: "Resume", route: "/resume/" }];
const CHECKS = ["axe", "keyboard", "no JavaScript", "reduced motion", "layout"];
const ACCEPTED = [
  { topic: "layout", message: /^text is cut off/, target: /^a > span "Kickstarter"$/, reason: "the name stands in a closed strip that opens for a pointer and for the keyboard" },
  { topic: "layout", message: /^text is cut off, perhaps on purpose$/, target: /^figcaption > b "/, reason: "a small film does not show its title, and the name of its play button contains it" },
  { topic: "axe", message: /^video-caption:/, target: /^video\[src\$="marble\./, reason: "the film has no sound, and the words after its title say what it shows" },
  { topic: "contrast", message: /pattern-filled text/, target: /^(h1 > \.hologram-word|span\[aria-label="(Amount in dollars|Your word)"\])$/, reason: "these words are large, and materials-in-browser.test.mjs measures them at each place of the light: at least 9 tenths of the amount and more than half of the ink of a hologram have 3 to 1 or more" },
  { topic: "no JavaScript", message: /do nothing/, target: /^(input\.lcars-title|ul\.lcars-lines\S* > li\S* > input\S*|strong\.foil-word > span|em\.hologram-word > span)$/, reason: "somebody can still type an amount and a word without JavaScript, only the light stands still. The list on the panel does not count or keep its lines" },
  { topic: "no JavaScript", message: /may do nothing/, target: /^(((div\.pull-menu > )?fieldset > )?label:nth-child\(\d+\) > input|(div\.foil-colors > )?input:nth-child\(\d\)|select|input\.weather-place|div\.keyboard-display\S* > input|input\.lcars-title|ul\.lcars-lines\S* > li\S* > input\S*)$/, reason: "the results page says that the things that need a script do not react, and a color, a status and a text can still be chosen or typed" },
  { topic: "no JavaScript", message: /main text is missing/, target: /^(div\.globe > output|span\.thermostat-face\S* > b|b > i|li\.answer-in|li\.is-person\S* > i|label\.lcars-label\S*)$/, reason: "the results page says that the things that need a script do not react" },
  { topic: "keyboard", message: /covered by something else/, target: /^div\.thermostat\S* > input$/, reason: "the dial lies on its slider, and a ring around the knob shows the focus" },
  { topic: "keyboard", message: /focus mark is small/, target: /^select$/, reason: "the ring runs around the whole task card, and focus-in-browser.test.mjs measures it" },
  { topic: "keyboard", message: /focus jumps back up/, target: /^select$/, reason: "the things on the table lie beside each other, and the focus goes to them in the order of their lower edges" },
  { topic: "hit areas", message: /^under 24 px/, target: /^((div\.pull-menu > )?fieldset > )?label:nth-child\(\d+\) > input \(0 x 0 px\)$/, reason: "the dots of a closed color menu lie inside the press area of its swatch, which opens them at 24 px or more" },
  { topic: "contrast", message: /too low against what is behind it/, target: /^\.lcars-label:nth-child\(6\) > b \(.* 1% of the text too low\)$/, reason: "the empty box of these letters reaches 0.1 px past its block, and the letters do not" },
];
const KINDS = {
  link: "Link", button: "Button", radio: "Radio button", switch: "Switch", checkbox: "Checkbox", slider: "Slider",
  textbox: "Text field", combobox: "Menu", DisclosureTriangle: "Disclosure", region: "Text that scrolls", list: "List that scrolls", log: "Messages that scroll",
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
  if (spawnSync(process.execPath, ["node_modules/astro/bin/astro.mjs", "build"], { cwd: root, stdio: "inherit" }).status !== 0) throw new Error("astro build failed");
  const browser = await chromium.launch();
  try {
    const site = await serve(dist);
    const pages = await Promise.all(PAGES.map(({ name, route }, i) =>
      auditPage(browser, { url: site.origin + route, name }, path.join(tmpdir(), "record-accessibility", String(i)), CHECKS)));
    site.close();
    const about = { date: new Date().toLocaleDateString("sv"), browser: `Chromium ${browser.version().split(".")[0]}`, axe: axe.version };
    const record = `${JSON.stringify(recordOf(pages, about), null, 2)}\n`;
    mkdirSync(path.join(root, "audit-results"), { recursive: true });
    writeFileSync(path.join(root, "audit-results/accessibility.json"), record);
  } finally {
    await browser.close();
  }
}
