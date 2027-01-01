import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { siteProblems } from "./check.mjs";
import { loadsOfPages } from "./page-loads.mjs";

const noise = (kib) => Buffer.from(Array.from({ length: kib * 1024 }, () => Math.random() * 256));
const page = (head, body = "") => `<!doctype html><html lang="en"><head><title>T</title><link rel="canonical" href="/">${head}</head><body><h1>x</h1>${body}</body></html>`;
const LINE = { html: 1, css: 0, js: 0, fonts: 0, images: 20 };

async function warningsOf(files, lines) {
  const dist = mkdtempSync(path.join(tmpdir(), "loads-"));
  try {
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dist, name)), { recursive: true });
      writeFileSync(path.join(dist, name), text);
    }
    return siteProblems(dist, lines.named, { loads: await loadsOfPages(dist), phoneLines: lines.phone }).warnings.join("\n");
  } finally {
    rmSync(dist, { recursive: true });
  }
}

const NAMED_ONLY = page('<style>:root { --chosen: url("/light.webp"); --other: url("/heavy.webp") } body { background: var(--chosen) }</style>');
const files = { "light.webp": noise(15), "heavy.webp": noise(90) };

test("a texture that the CSS names and no phone loads does not warn", async () => {
  assert.equal(await warningsOf({ ...files, "index.html": NAMED_ONLY }, { named: { "/": LINE } }), "");
});

test("red: a picture over the line that a phone loads warns, from the CSS, from the page and from a script", async () => {
  const now = {
    "index.html": NAMED_ONLY.replace("var(--chosen)", "var(--other)"),
    "b/index.html": page("", '<img src="/heavy.webp" srcset="/light.webp 1x, /heavy.webp 1.5x" alt="">'),
    "c/index.html": page('<script>new Image().src = "/heavy.webp"</script>'),
  };
  for (const [file, text] of Object.entries(now)) {
    const route = `/${path.dirname(file)}`.replace("/.", "/"), isByScript = file.startsWith("c");
    assert.match(await warningsOf({ ...files, [file]: text }, isByScript ? { phone: { [route]: LINE } } : { named: { [route]: LINE } }), /images weight 9\d\.\d KB, over the line of 21\.0 KB/, file);
  }
});
