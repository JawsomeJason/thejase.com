import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { devPages, marksOf } from "./dev-pages.mjs";

const { "astro:config:setup": setup, "astro:build:done": done } = devPages.hooks;

async function build(files) {
  const folder = mkdtempSync(path.join(tmpdir(), "dev-pages-"));
  try {
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(folder, name)), { recursive: true });
      writeFileSync(path.join(folder, name), text);
    }
    await done({ dir: pathToFileURL(`${folder}/`) });
  } finally {
    rmSync(folder, { recursive: true });
  }
}

test("only the development server has the pages", () => {
  const routesOf = (command) => {
    const routes = [];
    setup({ command, injectRoute: ({ pattern }) => routes.push(pattern) });
    return routes;
  };
  assert.deepEqual(routesOf("dev"), ["/accessibility", "/labs/raised-button"]);
  assert.deepEqual(routesOf("build"), []);
});

test("a build stops when it contains such a page", async () => {
  await assert.rejects(build({ "accessibility/index.html": "<h1>Results</h1>" }), /accessibility\/index\.html is a page for development only/);
  await assert.rejects(build({ "accessibility.html": "<h1>Results</h1>" }), /accessibility\.html is a page/);
});

test("a build stops when anything in it links to such a page", async () => {
  for (const [file, text] of [
    ["index.html", '<a href="/accessibility/">Results</a>'],
    ["index.html", "<a href=/accessibility>Results</a>"],
    ["resume/index.html", '<a href="../accessibility/#axe-title">Results</a>'],
    ["sitemap-0.xml", "<loc>https://thejase.com/accessibility/</loc>"],
    ["_astro/menu.js", 'location.href="/accessibility/"'],
  ]) await assert.rejects(build({ [file]: text }), new RegExp(`${file} links to /accessibility/`), text);
});

test("the word itself and the addresses of other sites are fine", async () => {
  await build({ "index.html": '<h2 id="accessibility">Accessibility</h2><a href="#accessibility">Keyboard</a><a href="https://www.example.com/accessibility/">Theirs</a><a href="/accessibility-notes/">Notes</a>' });
});

test("a build stops when it contains a word, a style or a script of the lesson that only development shows", async () => {
  const marks = await marksOf();
  for (const mark of ["Two shapes stand on the pages of this site", "--words-apart", "lesson-controls"]) {
    const found = marks.find((one) => one.startsWith(mark));
    assert.ok(found, `"${mark}" is no mark of the lesson`);
    await assert.rejects(build({ "labs/raised-button/index.html": `<p>${found}</p>` }), /index\.html has ".*" from src\/dev\//);
  }
});
