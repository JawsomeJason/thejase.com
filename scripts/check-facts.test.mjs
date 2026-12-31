import assert from "node:assert/strict";
import test from "node:test";
import { EDUCATION, factProblems } from "./check-facts.mjs";

const markdown = `# Resume

## Experience

### Acme
Lead Engineer
Jan 2015 - Mar 2018

- Built 55 components with 4 engineers, on 80% of pages.
- Led the front end of Acme Market.

### Network Group
Engineer, then Manager
Oct 2009 - Aug 2011

- Made the player for Food Channel.
- Managed four engineers from June 2010.
`;
const deck = (acme = {}) => ({
  companies: {
    acme: { name: "Acme", years: "2015 to 2018", role: "Lead Engineer", job: "I built 55 components.", ...acme },
    market: { name: "Acme Market", years: "2016 to 2017", role: "Lead Engineer" },
    food: { name: "Food Channel", years: "2010 to 2011", role: "Engineer" },
  },
});
const GROUP = { company: "Network Group", role: "Engineer, then Manager", promotionNote: "manager from Jun 2010", work: [] };
const lcars = (acme = {}, group = {}) => [{ ...GROUP, ...group }, { company: "Acme", role: "Lead Engineer", work: ["From nothing to 80% of pages.", ["See ", { text: "it" }, "."]], ...acme }];

test("the education line of the resume passes", () => {
  assert.deepEqual(factProblems({ markdown: `${markdown}\n## Education\n\n${EDUCATION}\n`, deck: deck(), lcars: lcars() }).problems, []);
});

test("pages that agree pass, also a project and a brand that stand inside a job", () => {
  assert.deepEqual(factProblems({ markdown, deck: deck(), lcars: lcars() }), { problems: [], warnings: [] });
});

for (const [name, facts, words] of [
  ["other years on a company page", { deck: deck({ years: "2015 to 2019" }) }, 'companies.acme.years is "2015 to 2019"'],
  ["another role on a company page", { deck: deck({ role: "Manager" }) }, 'companies.acme.role is "Manager"'],
  ["a company that the resume does not know", { deck: deck({ name: "Other" }) }, "names no job at Other"],
  ["another role in the LCARS resume", { lcars: lcars({ role: "Engineer" }) }, '"role" is "Engineer"'],
  ["years that run backwards on the page of a brand", { deck: deck({ years: "2018 to 2015" }) }, 'companies.acme.years is "2018 to 2015"'],
  ["another month inside a job", { lcars: lcars({}, { promotionNote: "manager from Jun 2011" }) }, "manager from Jun 2011"],
  ["a job that the LCARS resume lacks", { lcars: [GROUP] }, "has no job at Acme"],
])
  test(`${name} fails, and the message says what the resume says`, () => {
    const { problems } = factProblems({ markdown, deck: deck(), lcars: lcars(), ...facts });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].includes(words) && problems[0].includes("src/content/resume.md"), problems[0]);
  });

for (const other of ["B.S., Computer Science", "Bachelor of Science", "University of Tennessee, Knoxville", `${EDUCATION}, 2001`])
  test(`"${other}" fails in every text, and the message names the words to write`, () => {
    const facts = { markdown, deck: deck(), lcars: lcars() };
    for (const some of [{ markdown: `${markdown}\n${other}\n` }, { deck: deck({ job: other }) }, { texts: { "a.ts": JSON.stringify({ title: other }) } }]) {
      const { problems } = factProblems({ ...facts, ...some });
      assert.ok(problems.length > 0 && problems.every((line) => line.endsWith(`Write "${EDUCATION}"`)), problems.join());
    }
  });

for (const [job, write] of [
  ["Conversion rose about 340%.", "Conversion for mobile visitors rose 144%."],
  ["I built all of its front end.", "I led its front end and wrote most of its CSS."],
  ["I led the slash commands.", "I led a later version of the slash commands in Unicycle Inbox."],
  ["I built one rulebook of user roles. It helped.", "I helped build one rulebook of user roles and a parser for it."],
])
  test(`"${job}" fails, and the message names the sentence to write`, () => {
    const { problems } = factProblems({ markdown, deck: deck({ job }), lcars: lcars() });
    assert.equal(problems.length, 1);
    assert.ok(problems[0].endsWith(`Write "${write}"`), problems[0]);
    assert.deepEqual(factProblems({ markdown, deck: deck({ job: write }), lcars: lcars() }).problems, []);
  });

test("another figure is a warning with both values", () => {
  const { problems, warnings } = factProblems({ markdown, deck: deck({ job: "I built 45 components." }), lcars: lcars() });
  assert.deepEqual(problems, []);
  assert.deepEqual(warnings, ["src/content/deck.json: companies.acme says 45 components, and src/content/resume.md says 55"]);
});
