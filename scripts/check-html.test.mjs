import assert from "node:assert/strict";
import { test } from "node:test";
import { htmlProblems, withoutExhibits } from "./check-html.mjs";

const page = (body) => `<!DOCTYPE html>\n<html lang="en">\n<head><title>A page</title></head>\n<body>${body}</body>\n</html>`;
const EXHIBIT = '<div><template shadowrootmode="open"><h1>Its own title</h1><template><p>In it</p></template><main></main></template></div>';

test("an exhibit is not a part of the page, whatever stands in it", async () => {
  assert.equal(withoutExhibits(`<p>One</p>${EXHIBIT}<p>Two</p>`), "<p>One</p><div></div><p>Two</p>");
  assert.deepEqual(await htmlProblems(page(`<main><h1>Title</h1>${EXHIBIT}</main>`)), []);
});

test("a heading that skips a level and an inline style fail", async () => {
  const problems = (await htmlProblems(page('<main><h1>Title</h1><h3 style="color: red">Part</h3></main>'))).join("\n");
  assert.match(problems, /heading-level/);
  assert.match(problems, /no-inline-style/);
});
