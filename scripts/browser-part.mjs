import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));
export const FILES = read("../package.json").scripts["test:browser"].match(/scripts\/\S+\.test\.mjs/g);
const SECONDS = read("./browser-seconds.json");
const SECONDS_OF_A_NEW_FILE = 60;

export function partsOf(files, count, seconds = SECONDS) {
  const parts = Array.from({ length: count }, () => ({ files: [], seconds: 0 }));
  const needs = (file) => seconds[file] ?? SECONDS_OF_A_NEW_FILE;
  for (const file of files.toSorted((a, b) => needs(b) - needs(a))) {
    const part = parts.reduce((least, one) => (one.seconds < least.seconds ? one : least));
    part.files.push(file);
    part.seconds += needs(file);
  }
  return parts.map((part) => part.files);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [part, count] = process.argv[2].split("/").map(Number);
  const files = partsOf(FILES, count)[part - 1];
  console.log(files.join("\n"));
  process.exitCode = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit" }).status ?? 1;
}
