/**
 * Compares the years and roles of the company pages, and the roles and the month of promotion in the LCARS resume, with the resume. Another figure warns.
 * src/content/resume.md says what is right.
 * Run: node scripts/check-facts.mjs
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RESUME = "src/content/resume.md";
const DECK = "src/content/deck.json";
const LCARS = "src/content/resume-lcars.ts";
const LABELS = "src/content/labels.json";

const OTHER_ROLE_IN_LCARS = { "Scripps Networks Interactive": "Manager, Front-End Engineering" };
const HAS_NO_PAGE = ["Independent Consultant"];

export const EDUCATION = "Bachelor's degree, Computer Science, University of Tennessee, Knoxville";
const WORDS_TO_USE = [
  { other: /\b340 ?(?:%|percent)/i, write: "Conversion for mobile visitors rose 144%." },
  { other: /\ball of its front end\b/i, write: "I led its front end and wrote most of its CSS." },
  { other: /\bled the slash commands\b/i, write: "I led a later version of the slash commands in Unicycle Inbox." },
  { other: /^(?!.*\bhelped\b).*\brulebook\b/i, write: "I helped build one rulebook of user roles and a parser for it." },
  { other: new RegExp(`^(?!\\s*${EDUCATION}\\s*$).*(?:\\bB\\.S\\.|\\bBachelor|University of Tennessee|Computer Science)`, "i"), write: EDUCATION },
];
const sentencesIn = (text) => text.split(/\n|"|(?<=[.!?])\s+/);
const wordingProblems = (place, text) =>
  sentencesIn(text).flatMap((sentence) => WORDS_TO_USE.filter(({ other }) => other.test(sentence)).map(({ write }) => `${place} says "${sentence.trim()}". Write "${write}"`));

const MONTH = /\b([a-z]{3})[a-z]* (\d{4})\b|\bpresent\b/gi;
const monthsIn = (dates) => [...dates.matchAll(MONTH)].map(([, month, year]) => (month ? `${month.toLowerCase()} ${year}` : "present"));
const yearsIn = (dates) => {
  const years = (dates.match(/\d{4}|present/gi) ?? []).map((year) => (/present/i.test(year) ? Infinity : Number(year)));
  const [from, to = from] = years;
  return years.length > 0 && years.length < 3 && from <= to ? { from, to } : undefined;
};
const FIGURE = /(?<![\d.,])(\d[\d.,]*)(%| (?:components|engineers))/g;
const figuresIn = (words) => [...words.matchAll(FIGURE)].map(([, value, unit]) => ({ value, unit: unit.trim() }));

const jobsOf = (markdown) =>
  markdown.split(/^## /m).find((part) => part.startsWith("Experience")).split(/^### /m).slice(1).map((block) => {
    const [company, role, dates, ...lines] = block.split("\n").map((line) => line.trim()).filter(Boolean);
    return { company, role, dates, words: lines.join("\n") };
  });

export function factProblems({ markdown, deck, lcars, texts = {} }) {
  const jobs = jobsOf(markdown);
  const inDeck = new Set();
  const inLcars = new Set();
  const problems = [[RESUME, markdown], [DECK, JSON.stringify(deck)], ...Object.entries(texts)].flatMap(([place, text]) => wordingProblems(place, text));
  const warnings = [];

  const compareFigures = (place, words, job) => {
    const known = figuresIn(job.words);
    for (const { value, unit } of figuresIn(words)) {
      const same = known.filter((figure) => figure.unit === unit);
      if (same.length && !same.some((figure) => figure.value === value))
        warnings.push(`${place} says ${value} ${unit}, and ${RESUME} says ${same.map((figure) => figure.value).join(" and ")}`);
    }
  };

  for (const [id, company] of Object.entries(deck.companies)) {
    const place = `${DECK}: companies.${id}`;
    const own = jobs.find((job) => job.company === company.name);
    const job = own ?? jobs.find((job) => job.words.includes(company.name));
    if (!job) {
      problems.push(`${place}: ${RESUME} names no job at ${company.name}`);
      continue;
    }
    inDeck.add(job);
    const [said, right] = [yearsIn(company.years), yearsIn(job.dates)];
    if (!said || !right || (own ? said.from !== right.from || said.to !== right.to : said.from < right.from || said.to > right.to))
      problems.push(`${place}.years is "${company.years}", and ${RESUME} says "${job.dates}"`);
    if (company.role !== job.role && !job.role.startsWith(`${company.role}, then `))
      problems.push(`${place}.role is "${company.role}", and ${RESUME} says "${job.role}"`);
    compareFigures(place, JSON.stringify(company), job);
  }

  for (const { company, role, promotionNote = "", work } of lcars) {
    const place = `${LCARS}: ${company}`;
    const job = jobs.find((job) => job.company.startsWith(company));
    if (!job) {
      problems.push(`${place}: ${RESUME} has no job of this name`);
      continue;
    }
    inLcars.add(job);
    if (monthsIn(promotionNote).some((month) => !monthsIn(job.words).includes(month))) problems.push(`${place}: "promotionNote" is "${promotionNote}", and ${RESUME} names no such month`);
    const title = OTHER_ROLE_IN_LCARS[job.company] ?? job.role;
    if (role !== title) problems.push(`${place}: "role" is "${role}", and ${RESUME} says "${title}"`);
    compareFigures(place, work.flat().map((part) => part.text ?? part).join(" "), job);
  }
  for (const job of jobs) {
    if (!inLcars.has(job)) problems.push(`${LCARS}: has no job at ${job.company}, which ${RESUME} names`);
    if (!inDeck.has(job) && !HAS_NO_PAGE.includes(job.company)) problems.push(`${DECK}: has no company page for ${job.company}, which ${RESUME} names`);
  }
  return { problems, warnings };
}

export async function readFacts(root) {
  const read = (file) => readFileSync(path.join(root, file), "utf8");
  const lcars = await import(path.join(root, LCARS));
  return { markdown: read(RESUME), deck: JSON.parse(read(DECK)), lcars: lcars.jobs, texts: { [LCARS]: JSON.stringify(lcars), [LABELS]: read(LABELS) } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { problems, warnings } = factProblems(await readFacts(path.join(import.meta.dirname, "..")));
  for (const warning of warnings) console.warn(`warning: ${warning}`);
  if (problems.length) {
    console.error(`fact check failed, ${problems.length} problem(s):\n${problems.map((line) => `  ${line}`).join("\n")}`);
    process.exitCode = 1;
  } else console.log("fact check passed");
}
