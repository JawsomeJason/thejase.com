import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { reasonToSkipSpeedRun } from "./speed-on-call.mjs";

const root = path.join(import.meta.dirname, "..");

const SIGNS_OF_TIMING = /(?:performance|Date)\.now\b|largest-contentful-paint|first-contentful-paint|long-animation-frame|longtask|event-timing|web-vitals|lighthouse|setCPUThrottlingRate|emulateNetworkConditions|Performance\.getMetrics|[Tt]racing\.start|performance\.measure|console\.time|hrtime/g;
/* Each number is exact, so that a new clock in one of these files shows up too. */
const ASKS = { "scripts/audit/checks.mjs": 5, "scripts/dev-lesson-in-browser.test.mjs": 2, "scripts/lamp-cost.mjs": 2, "scripts/move-in-browser.test.mjs": 5, "scripts/parallax-in-browser.test.mjs": 3, "scripts/raised-button-in-browser.test.mjs": 3 };
const NO_SPEED = {
  "labs/live-chat/page.html": [6, "when to try again, and how long a note stays"],
  "labs/live-chat/server.mjs": [5, "when a message came"],
  "labs/live-chat/start.mjs": [7, "when the server of the chat starts and ends"],
  "scripts/check-pages.test.mjs": [2, "keeps a page busy"],
  "scripts/contact.test.mjs": [1, "stops the clock of a test"],
  "scripts/guard.mjs": [3, "how long the guard itself takes"],
  "scripts/hologram-in-browser.test.mjs": [2, "ends a wait"],
  "scripts/lamp-in-browser.test.mjs": [2, "waits until a tile stands still"],
  "scripts/load-ahead.test.mjs": [3, "what came first, and ends a wait"],
  "scripts/move-parts.mjs": [3, "notes when a press and a page came, and no test judges it"],
  "scripts/page-loads.mjs": [6, "waits until the network is quiet, and counts bytes"],
  "scripts/printed-ink-in-browser.test.mjs": [1, "slows the page, so that its first picture can be seen"],
  "scripts/scroll-used.test.mjs": [1, "slows the page like a small phone, and judges no time"],
  "scripts/small-things.test.mjs": [9, "gives a script another time, and ends a wait"],
  "scripts/table-in-browser.test.mjs": [2, "ends a wait"],
  "scripts/walk.test.mjs": [1, "a number to start the chance from"],
  "scripts/weather/answers.mjs": [1, "the hour of the weather"],
};

function filesTimingWithoutCall(files) {
  return Object.entries(files).flatMap(([file, text]) => {
    const signs = text.match(SIGNS_OF_TIMING)?.length ?? 0, known = ASKS[file] ?? NO_SPEED[file]?.[0] ?? 0;
    if (signs !== known) return [`${file}: ${signs} clock(s), and ${known} are known. If a new one measures the speed of the site, ask for the call first (scripts/speed-on-call.mjs). Then write the number into scripts/speed-on-call.test.mjs`];
    const isAsking = /from "[./]*speed-on-call\.mjs"/.test(text) && /\b(?:startOnlyOnCall|reasonToSkipSpeedRun)\(/.test(text);
    return file in ASKS && !isAsking ? [`${file}: measures the speed of the site and does not ask for the call (scripts/speed-on-call.mjs)`] : [];
  });
}

const tracked = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "scripts", "labs", ".githooks", "package.json", "astro.config.mjs"], { cwd: root, encoding: "utf8" }).trim().split("\n")
  .filter((file) => /\.(?:m?[jt]s|sh|py|html|json)$|^\.githooks\//.test(file) && !file.startsWith("scripts/speed-on-call"));

test("everything that measures the speed of the site asks for the call of its owner", () => {
  const files = Object.fromEntries(tracked.map((file) => [file, readFileSync(path.join(root, file), "utf8")]));
  assert.deepEqual(filesTimingWithoutCall(files), []);
  assert.deepEqual(Object.keys({ ...ASKS, ...NO_SPEED }).filter((file) => !(file in files)), [], "these files are gone, so take them off the list");
});

test("red: a new timed script, a new clock in a file that is known, and a file that stops to ask", () => {
  const now = Object.fromEntries(tracked.map((file) => [file, readFileSync(path.join(root, file), "utf8")])), move = "scripts/move-in-browser.test.mjs";
  const red = (file, text) => assert.equal(filesTimingWithoutCall({ [file]: text }).length, 1, file);
  red("scripts/new.mjs", 'new PerformanceObserver(say).observe({ type: "largest-contentful-paint" });');
  red("scripts/new.mjs", "shown.push(performance.now());");
  red("package.json", '{ "scripts": { "speed": "lighthouse https://thejase.com/" } }');
  red("scripts/page-loads.mjs", `${now["scripts/page-loads.mjs"]}\nconsole.log(performance.now());`);
  red(move, `${now[move]}\nshown.push(performance.now());`);
  red(move, now[move].replaceAll("reasonToSkipSpeedRun", "nothing"));
});

test("a call has the date of today and words", () => {
  assert.equal(reasonToSkipSpeedRun("2027-01-02: measure the home page", "2027-01-02"), false);
  for (const [call, why] of [["", /nobody gave a call/], ["yes", /nobody gave a call/], ["2027-01-02:", /nobody gave a call/], ["2027-01-01: measure the home page", /this call is of 2027-01-01/]])
    assert.match(reasonToSkipSpeedRun(call, "2027-01-02"), why, call);
});

for (const entry of [["scripts/audit/audit.mjs", "https://thejase.com/"], ["scripts/lamp-cost.mjs"]])
  test(`${entry[0]} ends without a call, and says how to start it`, () => {
    const { status, stderr, stdout } = spawnSync(process.execPath, entry, { cwd: root, encoding: "utf8", env: { ...process.env, SPEED_CALL: "" }, timeout: 20_000 });
    assert.deepEqual([status, stdout], [2, ""]);
    assert.match(stderr, /^refused: speed runs only start when the owner of the site calls for one[\s\S]*SPEED_CALL="\d{4}-\d\d-\d\d: <the words>" (?:pnpm audit:page https:\/\/thejase\.com\/|node scripts\/lamp-cost\.mjs)/);
  });
