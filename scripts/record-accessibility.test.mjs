import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { auditAgeWarnings, hashOf } from "./check.mjs";
import { recordOf } from "./record-accessibility.mjs";

const page = (name, { findings = [], lowest = 7, role = "link", violations = 0, setups = {} } = {}) => ({
  name,
  findings,
  measures: {
    axe: { "light 1280": violations, "forced colors 1280": 0, ...setups },
    contrast: { "light 1280": { lowest }, "forced colors 1280": { lowest: 1 } },
    keyboard: { "1280": [{ path: "a", name: "Home", role, focus: "clear" }], "390": [] },
    noScript: { mainCharacters: 200, lostCharacters: 21 },
  },
});

test("the record holds what the results page prints", () => {
  assert.deepEqual(recordOf([page("Home page"), page("This page", { lowest: 5.5 })], { date: "2026-12-23" }), {
    date: "2026-12-23",
    pages: ["Home page", "This page"],
    setups: [{ setup: "light 1280", violations: [0, 0] }, { setup: "forced colors 1280", violations: [0, 0] }],
    lowestContrast: 5.5,
    hiddenWithoutScript: 11,
    stops: [{ name: "Home", kind: "Link" }],
  });
});

test("nothing is recorded when the page would claim more than the audit shows", () => {
  const refuses = (options, message) => assert.throws(() => recordOf([page("Home page", options)], {}), message);
  const review = (topic, message, ...targets) => ({ findings: [{ level: "review", topic, message, targets }] });
  refuses({ findings: [{ level: "fail", topic: "axe", message: "image-alt", targets: [] }] }, /\n {2}Home page: axe: image-alt$/);
  refuses({ violations: 2 }, /\n {2}Home page: axe: 2 violations counted at light 1280$/);
  refuses({ lowest: null }, /\n {2}Home page: contrast: no text measured at light 1280$/);
  assert.throws(() => recordOf([page("Home page", { setups: { "dark 390": 0 } }), page("Resume")], {}), /\n {2}Resume: axe: no violations counted at dark 390/);
  refuses(review("reduced motion", "slide still animates ()", "div.sheet"), /slide still animates/);
  refuses(review("hit areas", "under 24 px, allowed only if the space around it is clear"), /under 24 px/);
  refuses(review("contrast", "text over an image, gradient or overlap: too low against what is behind it", "h1 (4.40 to 4.60:1)"), /too low against what is behind it: h1 \(4\.40 to 4\.60:1\)$/);
  refuses(review("no JavaScript", "2 controls that may do nothing", "label:nth-child(1) > input", "button"), /may do nothing/);
  refuses(review("keyboard", "the focus mark is small or under 3:1", "nav > a"), /focus mark/);
  assert.equal(recordOf([page("Home page", review("no JavaScript", "1 control shown that can do nothing: Foil", "button.foil-card"))], {}).lowestContrast, 7);
  assert.throws(() => recordOf([page("Home page", { role: "treeitem" })], {}), /no word for the role "treeitem"/);
});

test("each audited page that changed since its audit gives a warning", () => {
  const dist = mkdtempSync(path.join(tmpdir(), "record-"));
  try {
    const home = path.join(dist, "index.html"), resume = path.join(dist, "resume/index.html");
    mkdirSync(path.dirname(resume));
    for (const file of [home, resume]) writeFileSync(file, "<h1>Page</h1>");
    const record = { date: "2026-12-23", hashes: { "/": hashOf(home), "/resume/": hashOf(resume) } };
    assert.deepEqual(auditAgeWarnings(dist, record), []);
    writeFileSync(resume, '<h1>Page</h1><img src="x.png"><button></button>');
    assert.deepEqual(auditAgeWarnings(dist, record), ["/accessibility/: /resume/ changed since its audit on 2026-12-23, run `pnpm record:accessibility`"]);
    assert.match(auditAgeWarnings(dist, { date: "2026-12-23" }).join(), /no page hashes, run `pnpm record:accessibility`/);
  } finally {
    rmSync(dist, { recursive: true });
  }
});

test("a title that a small film does not show is accepted, and one that it cuts is not", () => {
  const title = (level, message) => page("Home page", { findings: [{ topic: "layout", level, message, targets: ['figcaption > b "A marble run"'] }] });
  assert.doesNotThrow(() => recordOf([title("review", "text is cut off, perhaps on purpose")], {}));
  assert.throws(() => recordOf([title("fail", "text is cut off")], {}), /text is cut off/);
});
