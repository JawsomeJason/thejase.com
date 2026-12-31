import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { TIME_WITHOUT_HURRY_MS, stateProblems } from "./check-states.mjs";

async function look(style, body, longestMs) {
  const dist = mkdtempSync(path.join(tmpdir(), "states-"));
  try {
    writeFileSync(path.join(dist, "index.html"), `<!doctype html><html lang="en"><title>T</title><style>${style}</style><body>${body}</body></html>`);
    return await stateProblems(dist, longestMs);
  } finally {
    rmSync(dist, { recursive: true });
  }
}
const problemsOf = async (...page) => (await look(...page)).problems;
const WAYS = '<a href="/" rel="prev"><i></i></a><a href="/" rel="next"><i></i></a>';
const OPEN = "&:is(:hover, :focus-visible) { > i { translate: 0 } }";
const CLOSED = '&[rel="prev"] > i { translate: -9px } &[rel="next"] > i { translate: 9px }';

test("a rule for a state that stands before rules of equal weight for every element fails", async () => {
  const [problem, ...more] = await problemsOf(`a { ${OPEN} ${CLOSED} }`, WAYS);
  assert.match(problem, /^\/: translate of .*:hover.* > i never applies/);
  assert.deepEqual(more, []);
});

test("the same rule after them passes, and so does one that loses on some elements only", async () => {
  assert.deepEqual(await problemsOf(`a { ${CLOSED} ${OPEN} }`, WAYS), []);
  assert.deepEqual(await problemsOf('i::before { content: "" } b:hover > ::before { color: red }', "<b><i></i></b>"), []);
  assert.deepEqual(await problemsOf("b:hover { color: red } .plain { color: blue }", '<b>1</b><b class="plain">2</b>'), []);
});

test("a rule for a state that a later layer beats fails", async () => {
  assert.equal((await problemsOf("@layer low, high; @layer low { b:hover { color: red } } @layer high { b { color: blue } }", "<b>1</b>")).length, 1);
});

test("a page that the time does not reach is a warning and not a problem", async () => {
  const { problems, warnings } = await look("", "", 0);
  assert.deepEqual(problems, []);
  assert.match(warnings[0], /did not finish, 1 page\(s\) are left/);
});

test("a page that breaks the search is a problem", async () => {
  const [problem] = await problemsOf("b { color: red }", "<script>document.head.append = null</script>");
  assert.match(problem, /^\/: the search for rules of a state broke/);
});

test("each rule for a state on the built site can win", async () => {
  assert.deepEqual(await stateProblems(path.join(import.meta.dirname, "../dist"), TIME_WITHOUT_HURRY_MS), { problems: [], warnings: [] });
});
