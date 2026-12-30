/**
 * The tests before a push, on this computer.
 *
 *   pnpm guard                     the check, the quick tests, and the browser tests that your changes need
 *   pnpm guard --release           everything once, for the commit that you are on
 *   pnpm guard --verify <commit>   says whether a release run was green for exactly that commit
 *
 * Every run works in a folder of its own, so it neither reads nor writes your `dist/`.
 */
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { connect, createServer } from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { testsFor } from "./guard-rules.mjs";

// A hook gets the folder of its repository in these variables, and the folder of a run has to find its own.
for (const name of Object.keys(process.env)) if (name.startsWith("GIT_")) delete process.env[name];

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const RECORDS = path.join(process.env.XDG_STATE_HOME ?? path.join(os.homedir(), ".local/state"), "site-guard");
const FOLDER = "site-guard-";
const PORT = Number(process.env.GUARD_PORT ?? 47615);
const CORES = os.cpus().length;
const FEWEST = 2, MOST = 4;

const git = (args, cwd = ROOT) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 }).trim();
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const say = (line) => console.log(`guard: ${line}`);
const seconds = (since) => Math.round((Date.now() - since) / 1000);

/** One guard at a time on this computer. A port is the lock, because the system frees it when a run crashes. */
export async function takeTurn(port = PORT, tell = say) {
  let isTold = false;
  while (true) {
    const lock = createServer((socket) => socket.on("error", () => {}).resume().end(process.cwd()));
    const isMine = await new Promise((done, fail) => {
      lock.once("error", (error) => (error.code === "EADDRINUSE" ? done(false) : fail(error)));
      lock.listen({ port, host: "127.0.0.1", exclusive: true }, () => done(true));
    });
    if (isMine) return () => new Promise((done) => lock.close(done));
    if (!isTold) {
      const holder = await new Promise((done) => connect(port, "127.0.0.1").on("data", (data) => done(String(data))).on("error", () => done("another folder")).on("close", () => done("another folder")));
      tell(`another guard runs in ${holder}. This one waits for it.`);
      isTold = true;
    }
    await wait(1000);
  }
}

const running = new Set();

/** Runs a command to its end, or to its limit. Then the whole group goes, the browsers too. */
export function run(command, args, { cwd = ROOT, limit = 600, env = {} } = {}) {
  return new Promise((done) => {
    const began = Date.now();
    const child = spawn(command, args, { cwd, detached: true, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    let out = "", isLate = false;
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (data) => { out = (out + data).slice(-400_000); });
    const end = () => { try { process.kill(-child.pid, "SIGKILL"); } catch {} };
    running.add(end);
    const timer = setTimeout(() => { isLate = true; end(); }, limit * 1000);
    child.on("close", (code) => {
      clearTimeout(timer);
      running.delete(end);
      end();
      done({ isGreen: code === 0 && !isLate, isLate, out, seconds: seconds(began) });
    });
  });
}
export function reasonsIn(out) {
  const plain = out.replace(/\x1b\[[0-9;]*m/g, "");
  const from = plain.lastIndexOf("failing tests:");
  const lines = (from < 0 ? plain : plain.slice(from)).split("\n").filter((line) => line.trim() && !/^\s+at |ELIFECYCLE|failing tests/.test(line));
  const said = lines.filter((line) => /✖|Error|^\s*[+] |problem|failed|^ {2}\S/.test(line));
  const typeErrors = lines.filter((line) => / - error\b/.test(line)).slice(0, 6);
  return (from < 0 ? [...typeErrors, ...said.slice(typeErrors.length - 12)] : said.slice(0, 12)).map((line) => line.slice(0, 200));
}

export function missedIn(out, { isEveryPageSeen = false } = {}) {
  const lines = out.match(/^warning, \d+ goal\(s\) missed:\n((?: {2}.*\n)+)/m)?.[1].trimEnd().split("\n") ?? [];
  return lines.map((line) => line.trim()).filter((line) => !isEveryPageSeen || !line.includes("were not looked at"));
}

/** How much longer a run may take now: up to four times on a busy computer. */
const patience = () => Math.min(4, Math.max(1, os.loadavg()[0] / CORES / 2));

/** As many jobs at a time as the load allows. The results come back in any order. */
export async function pool(jobs, work, { most = MOST, fewest = FEWEST, load = () => os.loadavg()[0], pause = 2000 } = {}) {
  const left = [...jobs], results = [], busy = new Set();
  while (left.length || busy.size) {
    if (left.length && (busy.size < fewest || (busy.size < most && load() < CORES * 1.5))) {
      const job = left.shift();
      const one = work(job).then((result) => { results.push(result); busy.delete(one); });
      busy.add(one);
    } else await Promise.race([...busy, ...(left.length && busy.size < most ? [wait(pause)] : [])]);
  }
  return results;
}

/** The failed tests of a file by name. None after a time limit or a crash, because then the output does not name them all. */
export function failedIn({ out, isLate }) {
  const [before, after] = out.replace(/\x1b\[[0-9;]*m/g, "").split("failing tests:");
  return isLate || after === undefined ? [] : [...before.matchAll(/^✖ (.+) \([\d.]+ms\)$/gm)].map(([, name]) => name);
}

/** A failure runs again by itself. It counts as green only when two of three runs alone are green, and the record names it. */
export async function secondLook(failed, work, tell = say) {
  const red = [], repeated = [];
  for (const { job, ...first } of failed) {
    const names = job.only ? failedIn(first) : [];
    const alone = names.length ? job.only(`^(${names.map((name) => name.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&")).join("|")})$`) : job;
    tell(`${job.name} failed ${first.isLate ? "at its time limit" : `after ${first.seconds} s`}. ${names.length ? `${names.length} of its tests run` : "It runs"} again alone.`);
    const again = [await work(alone)];
    const isGreen = ({ isGreen, out }) => isGreen && !/^ℹ tests 0$/m.test(out);
    while (again.length < 3 && again.filter(isGreen).length < 2 && again.filter((one) => !isGreen(one)).length < 2) again.push(await work(alone));
    if (again.filter(isGreen).length === 2) {
      repeated.push(job.name);
      tell(`${job.name} is green twice alone. It failed ${again.length - 1} time${again.length > 2 ? "s" : ""}, and said at first:\n${reasonsIn(first.out).map((line) => `    ${line}`).join("\n")}`);
    } else {
      tell(`${job.name} fails alone too.`);
      red.push({ job, ...again.findLast((one) => !isGreen(one)) });
    }
  }
  return { red, repeated };
}

/** A folder with one commit and these new files, that shares the packages of this one. */
function folderOf(commit, extra = []) {
  for (const old of readdirSync(os.tmpdir()).filter((name) => name.startsWith(FOLDER))) {
    const [, pid] = old.match(/-(\d+)-/) ?? [];
    try { process.kill(Number(pid), 0); } catch { rmSync(path.join(os.tmpdir(), old), { recursive: true, force: true }); }
  }
  git(["worktree", "prune"]);
  const folder = mkdtempSync(path.join(os.tmpdir(), `${FOLDER}${process.pid}-`));
  git(["worktree", "add", "--detach", "--force", folder, commit]);
  // Each folder gets a cache of its own, because two builds that share one break each other.
  const packages = path.join(folder, "node_modules");
  mkdirSync(packages);
  for (const name of readdirSync(path.join(ROOT, "node_modules"))) if (![".astro", ".vite"].includes(name)) symlinkSync(path.join(ROOT, "node_modules", name), path.join(packages, name));
  for (const file of extra) {
    mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
    copyFileSync(path.join(ROOT, file), path.join(folder, file));
  }
  folders.add(folder);
  return folder;
}
const folders = new Set();
function dropFolders() {
  for (const folder of folders) try { git(["worktree", "remove", "--force", folder]); } catch { rmSync(folder, { recursive: true, force: true }); }
  folders.clear();
}

const recordOf = (commit) => path.join(RECORDS, `${commit}.json`);
export const readRecord = (commit) => (existsSync(recordOf(commit)) ? JSON.parse(readFileSync(recordOf(commit), "utf8")) : undefined);
function writeRecord(record) {
  mkdirSync(RECORDS, { recursive: true });
  writeFileSync(recordOf(record.commit), `${JSON.stringify(record, null, 2)}\n`);
}

const nameOf = (file) => file.replace(/^scripts\/|\.test\.mjs$/g, "");

async function guard({ commit, base, isRelease, extra = [], isSaved = true }) {
  const began = Date.now();
  const load = os.loadavg()[0];
  const leave = await takeTurn();
  const folder = folderOf(commit, extra);
  const stop = () => { for (const end of running) end(); dropFolders(); process.exit(1); };
  process.once("SIGINT", stop).once("SIGTERM", stop);
  try {
    const { scripts } = JSON.parse(readFileSync(path.join(folder, "package.json"), "utf8"));
    const all = scripts["test:browser"].match(/scripts\/\S+\.test\.mjs/g).map(nameOf);
    const changed = [...git(["diff", "--name-only", base, commit]).split("\n"), ...extra].filter(Boolean);
    const { tests, unsure, isEverything } = isRelease ? { tests: new Map(all.map((name) => [name, undefined])), unsure: [], isEverything: true } : testsFor(changed, all);
    say(`${commit.slice(0, 9)}${extra.length ? " and your new files" : ""}, ${changed.length} changed files, ${isEverything ? "all" : tests.size} of ${all.length} browser test files.`);
    if (unsure.length) say(`no rule knows ${unsure.slice(0, 5).join(", ")}, so everything runs. Add a rule to scripts/guard-rules.mjs.`);

    const red = [], repeated = [];
    const node = process.execPath;
    const built = await run(node, ["node_modules/astro/bin/astro.mjs", "build"], { cwd: folder, limit: 120 });
    if (!built.isGreen) red.push({ job: { name: "astro build" }, ...built });
    else {
      const times = JSON.parse(readFileSync(path.join(folder, "scripts/browser-seconds.json"), "utf8"));
      const needs = (name) => times[`scripts/${name}.test.mjs`] ?? 60;
      const shell = (name, line, cwd, seconds) => ({ name, command: ["sh", ["-c", line]], cwd, needs: seconds });
      const browserJob = (name, names) => ({ name, names, cwd: folder, needs: needs(name), only: (some) => browserJob(name, some), command: [node, ["--test", ...(names ? [`--test-name-pattern=${names}`] : []), `scripts/${name}.test.mjs`]] });
      const jobs = [
        shell("pnpm check", scripts.check, folderOf(commit, extra), 180),
        shell("pnpm test", scripts.test, folder, 90),
        ...(isRelease ? [shell("check-pages --all", "node scripts/check-pages.mjs --all", folder, 120)] : []),
        ...(isRelease ? [shell("pnpm record:accessibility", `${scripts["test:audit"]} && ${scripts["record:accessibility"]}`, folderOf(commit), 240)] : []),
        ...[...tests].map(([name, names]) => browserJob(name, names)).toSorted((a, b) => b.needs - a.needs),
      ];
      const work = async (job) => ({ job, ...(await run(...job.command, { cwd: job.cwd, limit: (60 + 2 * job.needs) * patience() })) });
      const results = await pool(jobs, async (job) => {
        const result = await work(job);
        say(`${result.isGreen ? "green" : "red  "} ${job.name}${job.names ? ` (${job.names})` : ""}, ${result.seconds} s`);
        if (result.isGreen) for (const missed of missedIn(result.out, { isEveryPageSeen: isRelease })) say(`goal missed: ${missed}`);
        return result;
      });
      const second = await secondLook(results.filter(({ isGreen }) => !isGreen), work);
      red.push(...second.red);
      repeated.push(...second.repeated);
    }
    for (const { job, isLate, out } of red) say(`RED: ${job.name}${isLate ? ", stopped at its time limit" : ""}\n${reasonsIn(out).map((line) => `    ${line}`).join("\n")}`);
    const record = { commit, tree: git(["rev-parse", `${commit}^{tree}`]), base, kind: isRelease ? "release" : "short", result: red.length ? "red" : "green", at: new Date().toISOString(), seconds: seconds(began), load: { before: Number(load.toFixed(1)), after: Number(os.loadavg()[0].toFixed(1)) }, files: [...tests.keys()], red: red.map(({ job }) => job.name), repeated };
    if (isSaved) writeRecord(record);
    say(`${record.result.toUpperCase()} after ${record.seconds} s${repeated.length ? `, ${repeated.length} file(s) only alone: ${repeated.join(", ")}` : ""}.${isSaved ? ` ${recordOf(commit)}` : ""}`);
    return !red.length;
  } finally {
    dropFolders();
    await leave();
  }
}

/** The commits that git is about to push, from the lines that it gives to a pre-push hook. */
export const commitsIn = (lines) => [...new Set(lines.split("\n").map((line) => line.split(" ")).filter(([, commit]) => commit && !/^0+$/.test(commit)).map(([, commit]) => commit))];

async function main([mode, given]) {
  const target = process.env.GUARD_BASE ?? "origin/master";
  if (mode === "--verify") {
    if (!/^[0-9a-f]{40}$/.test(given ?? "")) return say("give the full commit, all 40 signs."), 1;
    const record = readRecord(given);
    const isGood = record?.commit === given && record.kind === "release" && record.result === "green";
    say(isGood ? `${given} was green in a release run on ${record.at}.` : `${given} has no green release run. Check it out and run: pnpm guard --release`);
    return isGood ? 0 : 1;
  }
  os.setPriority(10);
  if (mode === "--hook") {
    for (const commit of commitsIn(readFileSync(0, "utf8"))) {
      const base = git(["merge-base", commit, target]);
      const isOnTarget = base === commit;
      if (isOnTarget) continue;
      const known = readRecord(commit);
      if (known?.result === "green" && (known.kind === "release" || known.base === base)) { say(`${commit.slice(0, 9)} is green since ${known.at}.`); continue; }
      if (!(await guard({ commit, base }))) {
        say("the push is stopped. Repair what is red, commit it, and push again. To see it run by itself: pnpm guard");
        return 1;
      }
    }
    return 0;
  }
  if (mode === "--release") {
    if (git(["status", "--porcelain"])) return say("a release run tests a commit, and you have changes that are in none. Commit them first."), 1;
    const commit = git(["rev-parse", "HEAD"]);
    return (await guard({ commit, base: git(["merge-base", commit, target]), isRelease: true })) ? 0 : 1;
  }
  if (mode) return say(`there is no ${mode}. Use nothing, --release or --verify <commit>.`), 1;
  // `stash create` makes a commit of what is not committed, and touches neither the files nor the stash.
  const dirty = git(["stash", "create"]);
  const extra = git(["ls-files", "--others", "--exclude-standard"]).split("\n").filter(Boolean);
  const commit = dirty || git(["rev-parse", "HEAD"]);
  return (await guard({ commit, base: git(["merge-base", "HEAD", target]), extra, isSaved: !dirty && !extra.length })) ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
