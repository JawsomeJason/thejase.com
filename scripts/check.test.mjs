import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { beforePaint, report, repoProblems, siteProblems } from "./check.mjs";

const page = (body, head = '<title>T</title><link rel="canonical" href="https://thejase.com/">', lang = ' lang="en"') =>
  `<!doctype html><html${lang}><head>${head}</head><body>${body}</body></html>`;

function check(files) {
  const dist = mkdtempSync(path.join(tmpdir(), "check-"));
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dist, name)), { recursive: true });
    writeFileSync(path.join(dist, name), content);
  }
  try {
    return siteProblems(dist);
  } finally {
    rmSync(dist, { recursive: true });
  }
}

const problems = (files) => check(files).problems;

test("a good page passes", () => {
  const good = '<h1 id="a">x</h1><a href="#a">a</a><a href="https://example.com/">b</a><img src="/i.png" alt=""><!-- <h1> -->';
  assert.deepEqual(problems({ "index.html": page(good), "i.png": "png" }), []);
});

test("each page rule fails with the page and the reason", () => {
  const found = problems({
    "index.html": page('<a href="/gone">g</a><a href="#no">n</a><img src="/I.png"><img src="/i.png"><a href="/100%">x</a><svg><title>no</title></svg>', "", ""),
    "i.png": "png",
  }).join("\n");
  for (const reason of [
    "/: broken internal link: /gone", "/: broken internal link, no such id: #no", "/: 0 h1", "/: missing <title>",
    "/: missing lang", "/: broken internal link: /I.png", "/: broken internal link: /100%", "/: missing canonical", "/: img without alt",
  ])
    assert.ok(found.includes(reason), `${reason}\n${found}`);
});

test("relative refs resolve from the page file, and srcset weighs one candidate", () => {
  const big = Buffer.from(Array.from({ length: 25 * 1024 }, () => Math.random() * 256));
  const body = '<h1>x</h1><img src="a.png" srcset="a.png 1x, b.png 2x" alt="">';
  assert.deepEqual(problems({ "r/index.html": page(body), "r/a.png": big, "r/b.png": big }), []);
});

test("over a weight goal warns and exits 0, a real problem exits 1", (t) => {
  for (const method of ["log", "warn", "error"]) t.mock.method(console, method, () => {});
  const noise = Buffer.from(Array.from({ length: 71 * 1024 }, () => Math.random() * 256));
  const head = '<title>T</title><link rel="canonical" href="/"><link rel="preload" as="font" href="/f.woff2">';
  const heavy = check({ "index.html": page("<h1>x</h1>", head), "f.woff2": noise });
  assert.deepEqual(heavy.problems, []);
  assert.match(heavy.warnings.join(), /^\/: fonts weight 71\.0 KB, over the 70 KB goal$/);
  assert.equal(report(heavy.problems, heavy.warnings), 0);
  assert.equal(report(["/: missing <title>"], heavy.warnings), 1);
});

test("pages over the same weight goal share one warning, which names the heaviest", () => {
  const noise = (kib) => Buffer.from(Array.from({ length: kib * 1024 }, () => Math.random() * 256));
  const head = (font) => `<title>T</title><link rel="canonical" href="/"><link rel="preload" as="font" href="/${font}">`;
  const { warnings } = check({ "index.html": page("<h1>x</h1>", head("a.woff2")), "b/index.html": page("<h1>x</h1>", head("b.woff2")), "a.woff2": noise(71), "b.woff2": noise(80) });
  assert.deepEqual(warnings, ["/b: fonts weight 80.0 KB, over the 70 KB goal, and 1 lighter page(s) over it"]);
});

test("two lockfiles and a stray root file fail", () => {
  assert.equal(repoProblems(["package.json", "pnpm-lock.yaml", "src/a.js"]).length, 0);
  assert.equal(repoProblems(["pnpm-lock.yaml", "yarn.lock", "=5.16.0"]).length, 2);
});

test("a phone that waits for tiles below its first window fails, and much HTML before the paint only warns", () => {
  const words = Buffer.from(Array.from({ length: 105 * 1024 }, () => Math.random() * 256)).toString("base64");
  const head = (waits) => `<title>T</title><link rel="canonical" href="/">${waits}`;
  const forWall = '<link rel="expect" href="#wall" blocking="render">';
  const forTile = `<link rel="expect" href="#wall" blocking="render" media="(width > 760px)"><link rel="expect" href="#t5" blocking="render" media="(width &lt;= 760px)">`;
  const tile = (at) => `<li class="tile a" id="t${at}"><template><ul><li>a<li>b</ul></template></li>`;
  const body = (first = "") => `<h1>x</h1>${first}<ul id="wall">${[1, 2, 3, 4, 5, 6].map(tile).join("")}</ul>`;
  assert.match(problems({ "index.html": page(body(), head(forWall)) }).join(), /^\/: a phone waits for 6 tiles before it paints, and its first window shows 5/);
  const good = page(body(), head(forTile));
  assert.deepEqual(problems({ "index.html": good }), []);
  assert.ok(beforePaint(good).endsWith(tile(5)));
  const pictured = (loading) => good.replace(tile(6), tile(6).replace("a<li>", `<img${loading} src="data:," alt=""><li>`));
  assert.match(problems({ "index.html": pictured("") }).join(), /^\/: 1 picture\(s\) in tiles below the first window of a phone load at once/);
  assert.deepEqual(problems({ "index.html": pictured(' loading="lazy"') }), []);
  const heavy = check({ "index.html": page(body(words), head(forTile)) });
  assert.deepEqual(heavy.problems, []);
  assert.match(heavy.warnings.join("\n"), /^\/: a phone needs \d+\.\d KB of HTML before it paints, over the 95 KB goal$/m);
});
