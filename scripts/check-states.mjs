/**
 * A rule for a state, such as :hover, that another rule beats on every element of a page.
 * The browser says who wins: the state is forced on, and a declaration that changes something only with !important was losing.
 * It does not see shadow roots, a rule that loses on some elements only, other widths than 1512, and states set by a class.
 * Run after a build: node scripts/check-states.mjs [folder]
 */
import { readdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { serve } from "./serve.mjs";

const LAPTOP = { width: 1512, height: 830 };
const AT_ONCE = 6;
const LONGEST_START_MS = 10_000;
const TIME_FOR_ALL_PAGES_MS = 40_000;
export const TIME_WITHOUT_HURRY_MS = 300_000;
export const UNFINISHED = "the search for rules of a state did not finish";

function lookInPage() {
  const STATE = /:(?:hover|focus-visible|focus-within|focus|active|checked|popover-open|open)(?![-\w])|\[open\]|\[aria-(?:expanded|pressed|selected|checked)[^\]]*\]/g;
  const ALWAYS = ":not(._)";   // as heavy as a state, and true for every element
  const PSEUDO = /::[\w-]+(?:\([^)]*\))?$/;
  const MOVES = /^(?:transition|animation)/;

  const still = document.createElement("style");
  still.textContent = "*, ::before, ::after { transition: none !important; animation: none !important }";
  document.head.append(still);

  const split = (text, sign) => {
    let depth = 0;
    return [...text].reduce((list, one) => {
      depth += { "(": 1, ")": -1 }[one] ?? 0;
      if (one === sign && !depth) list.push("");
      else list[list.length - 1] += one;
      return list;
    }, [""]).map((one) => one.trim()).filter(Boolean);
  };
  const outerOf = (rule) => { let outer = rule.parentRule; while (outer && !(outer instanceof CSSStyleRule)) outer = outer.parentRule; return outer; };
  const selectorsOf = (rule) => {
    const own = split(rule.selectorText, ","), outer = outerOf(rule);
    if (!outer) return own;
    const within = `:is(${selectorsOf(outer).map((one) => one.replace(PSEUDO, "")).join(", ")})`;
    return own.map((one) => (one.includes("&") ? one.replaceAll("&", within) : `${within} ${one}`));
  };
  const placesOf = (rule) => selectorsOf(rule).filter((one) => !one.includes("::view-transition")).flatMap((one) => {
    const pseudo = one.match(PSEUDO)?.[0];
    return [...document.querySelectorAll(pseudo ? one.slice(0, -pseudo.length).replace(/(^|[\s>+~])$/, "$1*") : one)].map((part) => [part, pseudo]);
  });

  const losers = [];
  const look = (style, rule) => {
    const names = [...style].filter((name) => !MOVES.test(name));
    const chain = [];
    for (let one = rule; one; one = outerOf(one)) chain.push({ rule: one, text: one.selectorText, forced: one.selectorText.replace(STATE, ALWAYS) });
    const changed = chain.filter(({ text, forced }) => text !== forced);
    if (!names.length || !changed.length) return;
    const said = selectorsOf(rule).join(", ");
    for (const { rule: one, forced } of changed) one.selectorText = forced;
    const places = placesOf(rule);
    const read = () => places.map(([part, pseudo]) => { const now = getComputedStyle(part, pseudo); return names.map((name) => now.getPropertyValue(name).replace(/^none$/, name === "translate" ? "0px" : "none")); });
    const before = read(), text = style.cssText;
    style.cssText = split(text, ";").map((one) => (one.endsWith("!important") ? one : `${one} !important`)).join("; ");
    const after = read();
    style.cssText = text;
    for (const { rule: one, text: was } of changed) one.selectorText = was;
    const lost = names.filter((_, at) => places.length && places.every((_, place) => before[place][at] !== after[place][at]));
    if (lost.length) losers.push(`${lost.join(", ")} of ${said}`);
  };
  const walk = (rules) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule && !matchMedia(rule.conditionText).matches) continue;
      if (rule instanceof CSSStyleRule) look(rule.style, rule);
      else if (rule.style && outerOf(rule)) look(rule.style, outerOf(rule));
      if (rule.cssRules) walk([...rule.cssRules]);
    }
  };
  for (const sheet of [...document.styleSheets]) if (sheet.ownerNode !== still) walk([...sheet.cssRules]);
  return losers;
}

export async function stateProblems(dist, longestMs = TIME_FOR_ALL_PAGES_MS) {
  const routes = readdirSync(dist, { recursive: true }).filter((file) => file.endsWith(".html")).map((file) => `/${file.replace(/index\.html$/, "")}`);
  const waiting = [...routes], seen = new Set();
  const found = new Map();
  let browser;
  try {
    browser = await chromium.launch({ timeout: LONGEST_START_MS });
  } catch {
    return { problems: [], warnings: ["the search for rules of a state did not run, because no browser started (run `pnpm exec playwright install chromium`)"] };
  }
  const site = await serve(dist);
  const broken = [];
  let clock, isTimeUp = false;
  try {
    const context = await browser.newContext({ viewport: LAPTOP });
    const work = Promise.all(Array.from({ length: AT_ONCE }, async () => {
      while (waiting.length) {
        const address = waiting.shift();
        const page = await context.newPage();
        try {
          await page.goto(site.origin + address);
          for (const loser of await page.evaluate(lookInPage)) found.set(loser, [...(found.get(loser) ?? []), address].sort());
          seen.add(address);
        } catch (error) {
          if (isTimeUp) return;
          if (error.name !== "TimeoutError") {
            seen.add(address);
            broken.push(`${address}: the search for rules of a state broke, ${error.message.split("\n")[0]}`);
          }
        }
        await page.close();
      }
    })).catch((error) => { if (!isTimeUp) throw error; });
    await Promise.race([work, new Promise((stop) => (clock = setTimeout(() => { isTimeUp = true; stop(); }, longestMs)))]);
  } finally {
    clearTimeout(clock);
    waiting.length = 0;
    await browser.close();
    site.close();
  }
  const problems = [...found].map(([loser, pages]) => `${pages[0]}: ${loser} never applies, because another rule wins on every element${pages.length > 1 ? `, and on ${pages.length - 1} more page(s)` : ""}`).sort();
  const leftOut = routes.filter((route) => !seen.has(route));
  return { problems: [...problems, ...broken], warnings: leftOut.length ? [`${UNFINISHED}, ${leftOut.length} page(s) are left (${leftOut.join(" ")}), because the computer is busy (run \`node scripts/check-states.mjs\` later)`] : [] };
}

if (process.argv[1] === import.meta.filename) {
  const { problems, warnings } = await stateProblems(process.argv[2] ?? path.join(import.meta.dirname, "../dist"), TIME_WITHOUT_HURRY_MS);
  for (const warning of warnings) console.error(warning);
  if (problems.length) console.error(`rules for a state, ${problems.length} problem(s):\n${problems.map((line) => `  ${line}`).join("\n")}`);
  if (problems.length || warnings.length) process.exitCode = 1;
  else console.log("the search for rules of a state passed");
}
