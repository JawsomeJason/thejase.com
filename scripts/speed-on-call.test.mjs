import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { reasonToSkipSpeedRun } from "./speed-on-call.mjs";
import { ASKS, filesTimingWithoutCall, NO_SPEED, timesIn } from "./timed-files.mjs";

const root = path.join(import.meta.dirname, "..");

const tracked = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "scripts", "labs", ".githooks", "package.json", "astro.config.mjs"], { cwd: root, encoding: "utf8" }).trim().split("\n")
  .filter((file) => /\.(?:m?[jt]s|sh|py|html|json)$|^\.githooks\//.test(file) && !/^scripts\/(?:speed-on-call|timed-files)/.test(file));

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

test("what measures a time, and what only waits, takes a picture or counts bytes", () => {
  const measures = [
    "const t0 = performance.now(); await move(); say(performance.now() - t0);",
    "const loop = () => { const n = performance.now(); frames.push(Math.round(n - last)); last = n; requestAnimationFrame(loop); };",
    "requestAnimationFrame((now) => { gaps.push(now - last); });",
    "function frame(now) { gaps.push(now - last); last = now; requestAnimationFrame(frame); }",
    "const t0 = Date.now(); const ok = await shown.then(() => Date.now() - t0);",
    'assert.ok(\n  performance.now() - began < 60, "late");',
    "if (performance.now() - t0 > 100) throw new Error(late);",
    "const isFast = performance.now() - t0 < 100;",
    "out.first = performance.now(); return out;",
    'performance.getEntriesByType("navigation")[0].responseStart',
    'await tools.send("Performance.getMetrics")',
    "curl -s -w '%{time_starttransfer}' https://thejase.com/",
  ];
  const quiet = [
    "for (const end = Date.now() + 5000; Date.now() < end;) await page.waitForTimeout(50);",
    "while ((Date.now() - t0) < 5000) await look();",
    "const since = Date.now() - 2 * 86_400_000;",
    "let last = Date.now(); const isQuiet = () => open <= 0 && Date.now() - last >= 500;",
    "await wait(end - Date.now()); await page.click(tile, { timeout: 5000 - (performance.now() - began) });",
    "requestAnimationFrame((now) => { if (now - t0 >= 500) ok(); });",
    "const plans = await import(`${repo}/page.js?${Date.now()}`); await page.screenshot({ path: `shot-${Date.now()}.png` });",
    'await tools.send("Emulation.setCPUThrottlingRate", { rate: 4 }); await page.screenshot({ path });',
    "const response = await page.goto(home); console.log((await response.body()).length);",
  ];
  for (const text of measures) assert.ok(timesIn(text).length, text);
  for (const text of quiet) assert.deepEqual(timesIn(text), [], text);
});
