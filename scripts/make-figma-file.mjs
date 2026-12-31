import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { check, FILE, madeFrom, planNow } from "./check-figma-file.mjs";

if (process.platform !== "darwin") throw new Error("This runs on a Mac, because it closes the network for OpenPencil with sandbox-exec.");
const ROOT = path.join(import.meta.dirname, "..");
const own = path.join(import.meta.dirname, "figma-file");
const folder = mkdtempSync(path.join(os.tmpdir(), "figma-file-"));

function run(command, args, { input, env } = {}) {
  const done = spawnSync(command, args, { cwd: folder, input, encoding: "utf8", env: { ...process.env, ...env }, maxBuffer: 1 << 26 });
  if (done.status !== 0) throw new Error(`${command} ${args.slice(0, 6).join(" ")} ended with ${done.status}\n${(done.stderr + done.stdout).slice(-2000)}`);
}
const penciled = (args, input) => run("sandbox-exec", ["-p", "(version 1)(allow default)(deny network*)", process.execPath, "node_modules/@open-pencil/cli/bin/openpencil.js", ...args], { input, env: { OPENPENCIL_FONT_DIRS: folder } });

try {
  for (const name of ["package.json", "package-lock.json"]) copyFileSync(path.join(own, name), path.join(folder, name));
  run("npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"]);
  const { decompress } = await import(pathToFileURL(path.join(folder, "node_modules/woff2-encoder/dist/index.js")));
  writeFileSync(path.join(folder, "Besley.ttf"), await decompress(readFileSync(path.join(ROOT, "src/assets/fonts/brands/besley.woff2"))));
  writeFileSync(path.join(folder, "empty.html"), "<!doctype html><body></body>");
  penciled(["import", "empty.html", "-o", "file.fig"]);
  penciled(["eval", "file.fig", "--stdin", "-w", "-q"], `const PLAN = ${JSON.stringify(planNow())};\n${readFileSync(path.join(own, "draw.js"), "utf8")}`);
  mkdirSync(path.dirname(path.join(ROOT, FILE)), { recursive: true });
  copyFileSync(path.join(folder, "file.fig"), path.join(ROOT, FILE));
  writeFileSync(path.join(own, "made-from.json"), `${JSON.stringify(madeFrom(), null, 2)}\n`);
} finally {
  rmSync(folder, { recursive: true, force: true });
}
const problems = await check();
console.log(problems.join("\n") || `${FILE} is made, and it is in line with the tokens.`);
process.exitCode = problems.length ? 1 : 0;
