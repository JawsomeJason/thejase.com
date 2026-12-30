import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { get } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { commitsIn, failedIn, missedIn, pool, reasonsIn, run, secondLook, takeTurn } from "./guard.mjs";
import { RULES, testsFor } from "./guard-rules.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const ALL = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).scripts["test:browser"].match(/scripts\/\S+\.test\.mjs/g).map((file) => file.replace(/^scripts\/|\.test\.mjs$/g, ""));
const forFiles = (...files) => testsFor(files, ALL);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

test("each kind of change gets its tests", () => {
  assert.deepEqual([...forFiles("README.md", "docs/adr/README.md").tests], []);
  assert.equal(forFiles("src/small-things/code/globe.html").tests.get("small-things"), "(globe|^a )");
  assert.equal(forFiles("src/small-things/code/globe.html", "src/small-things/things.ts").tests.get("small-things"), undefined);
  assert.ok(forFiles("src/small-things/code/globe.html", "src/small-things/things.ts").tests.has("small-things"));
  assert.equal(forFiles("src/small-things/shared/thermostat.js").tests.get("small-things"), "(thermostat|^a )");
  assert.equal(forFiles("src/small-things/shared/put-in.js").tests.get("small-things"), undefined);
  assert.ok(forFiles("src/components/wall/Tile.astro").tests.has("tile-picture-in-browser"));
  assert.ok(forFiles("src/exhibits/pagerduty/invite/start.js").tests.has("pagerduty-in-browser"));
  assert.deepEqual([...forFiles("scripts/walk.test.mjs").tests.keys()], ["walk"]);
  assert.equal(forFiles("src/styles/thejase/tokens.css").tests.size, ALL.length);
});

test("a file that no rule knows gets every test, and is named", () => {
  const { tests, unsure, isEverything } = forFiles("README.md", "src/new-folder/new.ts");
  assert.deepEqual([tests.size, unsure, isEverything], [ALL.length, ["src/new-folder/new.ts"], true]);
});

test("every file of the repository has a rule, and every test that a rule names is there", () => {
  const files = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" }).trim().split("\n");
  assert.deepEqual(forFiles(...files).unsure, []);
  const named = new Set(RULES.flatMap(([, needs]) => (Array.isArray(needs) ? needs : [])).map((need) => need.file ?? need));
  assert.deepEqual([...named].filter((name) => !existsSync(new URL(`${name}.test.mjs`, import.meta.url))), []);
  const reached = new Set([...forFiles(...files.filter((file) => !file.startsWith("scripts/") && !["package.json", "pnpm-lock.yaml"].includes(file) && !testsFor([file], ALL).isEverything)).tests.keys()]);
  assert.deepEqual(ALL.filter((name) => !reached.has(name) && name !== "check-states"), [], "only a change of everything reaches these");
});

test("a second guard waits, and a guard that crashes leaves no lock", async (t) => {
  const port = 47700 + (process.pid % 200);
  const holder = spawn(process.execPath, ["-e", `import("${new URL("./guard.mjs", import.meta.url)}").then(async ({ takeTurn }) => { await takeTurn(${port}); console.log("held"); setInterval(() => {}, 1000); })`], { stdio: ["ignore", "pipe", "inherit"] });
  t.after(() => holder.kill("SIGKILL"));
  await new Promise((done) => holder.stdout.once("data", done));
  let isMine = false, turn;
  const told = await new Promise((tell) => { turn = takeTurn(port, tell).then((leave) => { isMine = true; return leave; }); });
  assert.equal(isMine, false);
  assert.match(told, /another guard runs in .+ waits for it/);
  holder.kill("SIGKILL");
  await (await turn)();
});

test("a program that looks at open ports does not hold up the end of a guard", async () => {
  const port = 47900 + (process.pid % 90);
  const leave = await takeTurn(port);
  await new Promise((done) => get(`http://127.0.0.1:${port}`).on("error", done));
  assert.equal(await Promise.race([leave().then(() => "left"), wait(2000)]), "left");
});

test("a run that hangs stops at its limit, with all that it started", async () => {
  const { isGreen, isLate, out } = await run("sh", ["-c", "sleep 60 & echo $!; wait"], { limit: 1 });
  assert.deepEqual([isGreen, isLate], [false, true]);
  await wait(200);
  assert.throws(() => process.kill(Number(out), 0), { code: "ESRCH" });
});

test("a busy computer gets fewer files at a time", async () => {
  const most = async (load) => {
    let busy = 0, seen = 0;
    await pool(Array.from({ length: 8 }), async () => { seen = Math.max(seen, ++busy); await wait(15); busy--; return {}; }, { load: () => load, pause: 1 });
    return seen;
  };
  assert.equal(await most(0), 4);
  assert.equal(await most(1000), 2);
});

test("a failure is green only when two of three runs alone are green, and it is named", async () => {
  const look = (runs) => secondLook([{ job: { name: "walk" }, isGreen: false, seconds: 1, out: "" }], async () => ({ isGreen: runs.shift(), seconds: 1, out: "" }), () => {});
  const of = async (...runs) => { const { red, repeated } = await look(runs); return [red.length, repeated]; };
  assert.deepEqual(await of(true, true), [0, ["walk"]]);
  assert.deepEqual(await of(false, true, true), [0, ["walk"]]);
  assert.deepEqual(await of(true, false, false), [1, []]);
  assert.deepEqual(await of(false, false), [1, []]);
});

test("a second look repeats the tests that failed, with all their parts, and no other", async (t) => {
  const folder = mkdtempSync(path.join(tmpdir(), "second-look-"));
  t.after(() => rmSync(folder, { recursive: true }));
  const file = path.join(folder, "a.test.mjs");
  writeFileSync(file, 'import { test } from "node:test"; test("one: (a|b) menu", async (t) => { await t.test("opens", () => { throw Error("no"); }); }); test("two", () => {});');
  const command = (names) => run(process.execPath, ["--test", ...(names ? [`--test-name-pattern=${names}`] : []), file], { cwd: folder, env: { NODE_TEST_CONTEXT: undefined } });
  const first = await command();
  assert.deepEqual(failedIn(first), ["one: (a|b) menu"]);
  const { red } = await secondLook([{ job: { name: "a", only: (names) => ({ name: "a", names }) }, ...first }], ({ names }) => command(names), () => {});
  assert.match(red[0].out, /✖ opens/);
  assert.doesNotMatch(red[0].out, /two/);
  assert.deepEqual(failedIn({ out: first.out, isLate: true }), []);
});

test("a red run says why in a few lines", () => {
  const out = "✔ fine\n✖ failing tests:\n\ntest at scripts/a.test.mjs:1:1\n✖ the menu opens (3ms)\n  AssertionError [ERR_ASSERTION]: it did not\n      at x (file:///a.mjs:1:1)\n";
  assert.deepEqual(reasonsIn(out), ["✖ the menu opens (3ms)", "  AssertionError [ERR_ASSERTION]: it did not"]);
  const types = `src/a.astro:3:1 - error ts(2551): no others here\n${"  /: too heavy, a problem\n".repeat(20)}`;
  assert.match(reasonsIn(types)[0], /error ts\(2551\)/);
});

test("a green check still says which goals it missed", () => {
  const [weight, unseen] = ["  /: html weight 184.5 KB, over the 15 KB goal", "  margins and pictures were not looked at on /resume/"];
  const out = `[build] Complete!\n\nwarning, 2 goal(s) missed:\n${weight}\n${unseen}\n\ncheck passed\n`;
  assert.deepEqual(missedIn(out), [weight, unseen].map((line) => line.trim()));
  assert.deepEqual(missedIn(out, { isEveryPageSeen: true }), [weight.trim()]);
  assert.deepEqual(missedIn("check passed\n"), []);
});

test("a hook reads the commits that go out, once each, and no deleted branch", () => {
  const [a, zero] = ["a".repeat(40), "0".repeat(40)];
  assert.deepEqual(commitsIn(`refs/heads/x ${a} refs/heads/x ${zero}\nrefs/heads/y ${a} refs/heads/y ${zero}\n(delete) ${zero} refs/heads/z ${a}\n`), [a]);
});
