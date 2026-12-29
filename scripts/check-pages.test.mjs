import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { chromium } from "playwright";
import sharp from "sharp";
import { pageProblems } from "./check-pages.mjs";

let browser, picture;
before(async () => {
  browser = await chromium.launch();
  picture = await sharp({ create: { width: 100, height: 50, channels: 3, background: "red" } }).png().toBuffer();
});
after(() => browser.close());

async function look(body, longestMs) {
  const dist = mkdtempSync(path.join(tmpdir(), "pages-"));
  try {
    writeFileSync(path.join(dist, "p.png"), picture);
    writeFileSync(path.join(dist, "index.html"), `<!doctype html><html lang="en"><title>T</title><body style="margin:0">${body}</body></html>`);
    return await pageProblems(browser, dist, { sizes: [[800, 600]], longestMs });
  } finally {
    rmSync(dist, { recursive: true });
  }
}

const NOTHING = { problems: [], warnings: [] };

test("text with a margin and a picture of its own size pass", async () => {
  assert.deepEqual(await look('<main style="padding:0 16px"><p>Hello</p><img src="p.png" alt=""></main>'), NOTHING);
});

test("text at the side of the window fails, and the message names the token", async () => {
  const { problems } = await look("<main><h1>Hello</h1></main>");
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^\/ at 800: "Hello" in h1 is 0px from the side.*--thejase-spacing-page/);
});

test("text that a box cuts by intent passes", async () => {
  assert.deepEqual(await look('<div style="overflow-x:auto;width:800px"><p style="width:2000px;white-space:nowrap;text-align:right">a strip that scrolls</p></div>'
    + '<span style="position:absolute;left:0;width:1px;height:1px;overflow:hidden;white-space:nowrap">for a screen reader</span>'), NOTHING);
});

for (const [name, body] of [
  ["a long heading in a box that hides what is too much", '<section style="overflow:hidden;padding:0 16px"><h1 style="white-space:nowrap;font-size:90px">A long heading that runs off the window</h1></section>'],
  ["a heading that a box cuts at the left side", '<section style="overflow-x:clip"><h1 style="margin-left:-20px">Hello</h1></section>'],
])
  test(`${name} fails`, async () => assert.match((await look(body)).problems.join("\n"), /from the side of the window/));

test("a title that its box cuts at the top fails, and a title that lies outside it as a whole passes", async () => {
  const title = (at) => `<div style="position:relative;overflow:clip;margin:0 16px;height:80px"><p style="position:absolute;margin:0;${at}">A marble run</p></div>`;
  const { problems } = await look(title("top:-10px;left:16px"));
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^\/ at 800: "A marble run" in .*p is cut off/);
  assert.deepEqual(await look(title("top:0;left:calc(100% + 16px);width:200px")), NOTHING);
});

test("a link that stands outside the window until it has the focus passes", async () => {
  assert.deepEqual(await look('<a href="#a" style="position:absolute;left:-9999px">Skip</a><a href="#a" style="position:absolute;top:-100px;left:0">Skip</a><a href="#a" style="position:absolute;left:0;clip-path:inset(50%)">Skip</a>'), NOTHING);
});

test("a page that goes away while it is looked at does not stop the check", async () => {
  const { problems, warnings } = await look('<script>location.href = "about:blank"; for (const end = Date.now() + 400; Date.now() < end;);</script>');
  assert.deepEqual(problems, []);
  assert.ok(warnings.length <= 1);
});

test("a picture that does not load fails", async () => {
  const { problems } = await look('<img src="gone.png" alt="">');
  assert.deepEqual(problems, ["/: /gone.png does not load (check that the file is there and is a picture)"]);
});

const TOO_SMALL = "/ at 800: /p.png is 100px wide and is shown at 300px (take a file of 300px or more, or make the place smaller)";
for (const [name, body] of [
  ["a picture in an exhibit", '<div><template shadowrootmode="open"><img src="p.png" alt="" width="300" height="150"></template></div>'],
  ["a ground that covers its box", '<div style="width:300px;height:150px;background:url(p.png) center / cover"></div>'],
  ["the second ground of a box with a zoom", '<div style="zoom:2;width:200px;height:75px;background:linear-gradient(red,red),url(p.png) 0 0 / 150px 75px no-repeat"></div>'],
  ["a ground before the text", '<style>p::before { content: ""; display: block; width: 300px; height: 150px; background: url(p.png) 0 0 / cover }</style><p></p>'],
  ["the cover of a film", '<video poster="p.png" width="300" height="150"></video>'],
])
  test(`${name} that is too small for its place fails`, async () => assert.deepEqual(await look(body), { problems: [TOO_SMALL], warnings: [] }));

for (const [name, body] of [
  ["a picture that stops at its own size", '<img src="p.png" alt="" style="width:300px;height:150px;object-fit:scale-down">'],
  ["a picture that is fitted into a larger box", '<img src="p.png" alt="" style="width:300px;height:50px;object-fit:contain">'],
  ["a picture with a padding", '<img src="p.png" alt="" style="width:100px;height:50px;padding:30px;border:5px solid">'],
  ["a picture that is turned", '<img src="p.png" alt="" style="margin:60px;rotate:30deg">'],
  ["a picture with more than one file", '<img srcset="p.png 100w" sizes="50px" src="p.png" alt="" style="width:100px">'],
  ["a ground that repeats at its own size", '<div style="width:300px;height:150px;background:url(p.png)"></div>'],
])
  test(`${name} passes`, async () => assert.deepEqual(await look(body), NOTHING));

const exhibit = (rules) => `<main data-slot style="height:300px"><div><template shadowrootmode="open"><style>:host, .view { display: block; height: 300px } .view { overflow: hidden auto } ${rules}</style><div class="view"><p style="height:900px"></p></div></template></div></main>`;

test("an exhibit that scrolls only after a press passes", async () => {
  assert.deepEqual(await look(exhibit(":host(:not(.used)) .view { overflow: hidden }")), NOTHING);
});

test("an exhibit that scrolls before a press fails", async () => {
  const { problems } = await look(exhibit(""));
  assert.deepEqual(problems, ["/: div.view scrolls before a visitor has pressed anything in its exhibit, so the page stops over it (add :host(:not(.used)) div.view { overflow: hidden })"]);
});

test("an area that keeps the scroll at its end fails", async () => {
  const { problems } = await look('<div style="height:100px;overflow:auto;overscroll-behavior:contain"><p style="height:300px"></p></div>');
  assert.deepEqual(problems, ["/: div keeps the wheel and the finger at its end, so the page stops (take away its overscroll-behavior)"]);
});

test("a computer that is too busy gives a warning and no failure", async () => {
  const { problems, warnings } = await look("<main><h1>Hello</h1></main>", 0);
  assert.deepEqual(problems, []);
  assert.match(warnings.join(), /^margins and pictures were not looked at on \/, because the computer is busy/);
});
