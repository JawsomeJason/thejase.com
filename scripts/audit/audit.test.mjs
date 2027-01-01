import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { auditPage, markdown } from "./audit.mjs";
import { CHECKS, largestPaint, lateBy } from "./checks.mjs";
import { serve } from "../serve.mjs";
import { reasonToSkipSpeedRun } from "../speed-on-call.mjs";

const work = mkdtempSync(path.join(tmpdir(), "audit-"));
const audits = {};
const WITHOUT_A_CALL = Object.keys(CHECKS).filter((check) => check !== "speed" || !reasonToSkipSpeedRun());
before(async () => {
  cpSync(fileURLToPath(new URL("./fixtures/", import.meta.url)), work, { recursive: true });
  writeFileSync(path.join(work, "broken/heavy.js"), `// ${randomBytes(30 * 1024).toString("base64")}`);
  const browser = await chromium.launch();
  try {
    for (const [name, only] of [["broken", WITHOUT_A_CALL], ["clean", WITHOUT_A_CALL], ["trap", ["keyboard"]], ["frame", ["keyboard"]], ["leaves", ["keyboard"]], ["moves", ["keyboard"]]]) {
      const site = await serve(path.join(work, name));
      audits[name] = await auditPage(browser, { url: `${site.origin}/`, name, line: name === "broken" ? { html: 9, fonts: 9, other: 9 } : undefined }, path.join(work, "out", name), only);
      site.close();
    }
  } finally {
    await browser.close();
  }
});
after(() => rmSync(work, { recursive: true }));

test("a clean page has no findings", () => {
  assert.deepEqual(audits.clean.findings, []);
  assert.deepEqual(audits.clean.measures.keyboard["1280"].map((s) => s.name),
    ["Skip to content", "Home", "About", "a link in a sentence", "Wide example", "A card link", "What I did at the first job", "What I did at the second job", "More", "Help", "Volume", "Search", "Go", "Home", "Back to top"]);
  assert.equal(audits.clean.measures.contrast["light 1280"].lowest > 4.5, true);
  assert.deepEqual([audits.clean, audits.broken].map(({ measures }) => measures.axe["light 1280"] > 0), [false, true]);
  assert.equal(audits.clean.measures.keyboard["1280"][0].role, "link");
});

const FAULTS = [
  ["axe", "fail", /^image-alt/, "img"],
  ["contrast", "fail", /^1\.\d+:1, needs 4\.5:1: #bbbbbb on #ffffff/, ".pale", "light 1280"],
  ["contrast", "fail", /over an image/, "100% of the text too low"],
  ["contrast", "review", /over an image/, ".picture", "dark 1280"],
  ["contrast", "fail", /#cccccc on #ffffff/, ".opt-out", "forced colors 1280"],
  ["hit areas", "fail", /^under 24 px and too close/, ".tiny:nth-child(9) (12 x 12 px)"],
  ["names", "fail", /^control with no name$/, "button"],
  ["names", "fail", /^2 controls share the name "What I did"/, "summary"],
  ["keyboard", "fail", /^nothing on screen changes/, ".no-ring"],
  ["keyboard", "fail", /off the screen$/, ".away"],
  ["keyboard", "fail", /covered by something else$/, ".under"],
  ["keyboard", "fail", /Tab never reaches$/, "#stolen"],
  ["no JavaScript", "fail", /of the main text is missing: "Written by JavaScript"/, "h2"],
  ["no JavaScript", "fail", /that can do nothing: .*Theme/, "#theme"],
  ["reduced motion", "fail", /^spin still moves \(rotate\) for over 5 seconds$/, ".spin"],
  ["reduced motion", "fail", /is hidden: "Only shown with motion on"/, ".late"],
  ["layout", "fail", /^the page scrolls sideways by \d+ px$/, ".wide", "320 px"],
  ["layout", "fail", /^the page scrolls sideways by \d+ px$/, ".wide", "200 percent zoom"],
  ["layout", "fail", /^text is cut off$/, ".cut", "1920 px"],
  ["layout", "fail", /^text is cut off$/, ".cut-beside-scroll", "1280 px"],
  ["speed", "warn", /^the largest paint is hidden from screen readers/, ".decoration"],
  ["speed", "warn", /^layout shift 0\.\d+, goal 0$/, "#moves"],
  ["weight", "warn", /^js weight \d+\.\d KB, over the line of 1\.0 KB/],
];
for (const [topic, level, message, target = "", where] of FAULTS)
  test(`catches ${topic}, ${level}: ${message.source}${where ? ` at ${where}` : ""}`, { skip: ["speed", "weight"].includes(topic) && reasonToSkipSpeedRun() }, () => {
    const seen = audits.broken.findings.filter((f) => f.topic === topic && f.level === level && message.test(f.message));
    const hit = seen.some((f) => (!target || f.targets.some((t) => t.includes(target))) && (!where || f.where.includes(where)));
    assert.ok(hit, JSON.stringify(seen.length ? seen : audits.broken.findings.filter((f) => f.topic === topic), null, 1));
  });

test("a page that moves between the two pictures does not look like a focus ring", () => {
  const without = audits.moves.findings.filter(({ message }) => /^nothing on screen changes/.test(message));
  assert.deepEqual(without.map(({ targets, where }) => [targets.length, where.includes("1280")]), [[1, true]], JSON.stringify(audits.moves.findings));
  assert.match(without[0].targets[0], /no-ring/);
});

test("a control that changes all the time still shows its focus ring", () => {
  assert.equal(audits.moves.measures.keyboard["1280"].find(({ path }) => path.includes("restless")).focus, "clear");
});

test("a control that drops focus does not end the walk", () => {
  assert.ok(audits.broken.measures.keyboard["1280"].some((s) => s.name === "After the stolen focus"));
});

test("reads a name while the control has focus, because it can hide afterwards", () => {
  assert.deepEqual(audits.leaves.measures.keyboard["1280"].map((s) => s.name), ["Seen while focused", "", "After both"]);
  assert.deepEqual(audits.leaves.findings.filter((f) => f.topic === "names").map((f) => [f.message, f.targets]), [["control with no name", ["button"]]]);
});

test("catches a keyboard trap", () => {
  const [trap, missed] = audits.trap.findings.filter((f) => f.level === "fail");
  assert.match(trap.message, /^focus is trapped/);
  assert.deepEqual(trap.targets, ["#editor"]);
  assert.match(missed.message, /because of the trap$/);
});

test("focus in a frame is judged on the control it lands on", () => {
  assert.deepEqual(audits.frame.findings.map(({ level, message, targets }) => [level, message, targets]), [
    ["fail", "nothing on screen changes when it has focus", ["#no-ring button"]],
    ["review", "could not be focused again to judge its focus mark", ["#reloads a", "#reloads button"]],
  ]);
  assert.deepEqual(audits.frame.measures.keyboard["1280"].map((s) => s.name),
    ["Before", "Focus rings show", "One focus ring is missing", "Reloads after the walk", "After"]);
});

test("the report names the page, the verdict and the throttling, and the screenshots exist", () => {
  const text = markdown(Object.values(audits).map((a) => ({ ...a, folder: a.name })));
  assert.match(text, /## broken[\s\S]*\*\*Fails\*\*[\s\S]*## clean[\s\S]*\*\*Passes\*\*: 0 broken/);
  if (!reasonToSkipSpeedRun()) assert.match(text, /Slow 4G applied by the browser/);
  for (const label of ["320-px", "200-percent-zoom", "forced-colors-390", "no-javascript", "reduced-motion"])
    assert.ok(existsSync(path.join(work, "out/clean", `${label}.png`)), label);
});

test("the largest paint is judged without the time that this computer needs to connect", () => {
  const run = (ms, connection) => ({ lcp: { ms, element: "h1" }, connection });
  const { ms, withConnection, range } = largestPaint([run(2300, 700), run(1500, 0), run(2100, 200), {}]);
  assert.deepEqual([ms, withConnection, range], [1600, 2300, [1500, 1900]]);
  assert.equal(largestPaint([{}]), undefined);
});

test("the home page may take 2.0 s and every other page 1.5 s", () => {
  const paint = (ms) => ({ ms, withConnection: ms + 700 });
  assert.equal(lateBy("https://thejase.com/", paint(2000)), false);
  assert.match(lateBy("https://thejase.com/", paint(2010)), /^LCP 2\.01 s, over the 2 s goal, and 2\.71 s with/);
  assert.equal(lateBy("https://thejase.com/resume/", paint(1500)), false);
  assert.match(lateBy("https://thejase.com/hgtv/", paint(1510)), /over the 1\.5 s goal/);
});
