import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { privatePage } from "./private-page.mjs";

const NAMES = ["PRIVATE_PAGE_PATH", "PRIVATE_PAGE_HTML", "VERCEL_ENV"];

async function buildWith(...values) {
  const before = NAMES.map((name) => process.env[name]);
  const set = (name, value) => (value === undefined ? delete process.env[name] : (process.env[name] = value));
  const folder = mkdtempSync(path.join(tmpdir(), "private-page-"));
  try {
    NAMES.forEach((name, i) => set(name, values[i]));
    await privatePage.hooks["astro:build:done"]({ dir: pathToFileURL(`${folder}/`), logger: { info() {} } });
    return Object.fromEntries(readdirSync(folder).map((name) => [name, readFileSync(path.join(folder, name, "index.html"), "utf8")]));
  } finally {
    NAMES.forEach((name, i) => set(name, before[i]));
    rmSync(folder, { recursive: true });
  }
}

test("the page stands at its address, with its HTML", async () => {
  assert.deepEqual(await buildWith("/a-page/", "<p>Hello</p>", "production"), { "a-page": "<p>Hello</p>" });
});

test("without its values a production build stops, and every other build goes on", async () => {
  await assert.rejects(buildWith("/a-page/", undefined, "production"), /not set/);
  await assert.rejects(buildWith(undefined, "<p>Hello</p>", "production"), /not set/);
  assert.deepEqual(await buildWith(undefined, undefined, "preview"), {});
});

test("only one folder is an address", async () => {
  for (const address of ["/", "/../out/", "a-page", "/a/b/"]) await assert.rejects(buildWith(address, "<p>Hello</p>"), /one folder/);
});
