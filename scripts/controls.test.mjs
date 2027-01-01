import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { GROUPS, NOT_PLAYABLE, PLAYABLE } from "../src/site/controls.ts";
import { contractOf } from "./check-aspects.mjs";
import { readSources } from "./read-css.mjs";

const ROOT = path.join(import.meta.dirname, "..");
const sources = readSources(ROOT);
const scripts = Object.entries(sources).filter(([file]) => file.startsWith("src/scripts/materials/")).map(([, text]) => text).join("\n");
const components = Object.entries(sources).filter(([file]) => file.startsWith("src/components/")).map(([, text]) => text).join("\n");
const css = Object.entries(sources).filter(([file]) => /^src\/styles\/(?:aspects|materials|thejase)\//.test(file)).map(([, text]) => text).join("\n");

export function controlProblems({ playable, notPlayable, groups, css }) {
  const registered = contractOf(css), known = { ...contractOf(components), ...registered }, problems = [];
  const declared = (name) => css.match(new RegExp(`:root\\s*\\{[^}]*?(?<![\\w-])${name}:\\s*([^;]+);`))?.[1].trim();
  const controls = groups.flatMap((group) => group.controls), shown = controls.map(({ property }) => property);

  for (const [name, { inherits }] of Object.entries(registered)) if (inherits && name.startsWith("--thejase-") && !(name in playable) && !(name in notPlayable)) problems.push(`${name} is a property of the whole page without a control. Add it to PLAYABLE or NOT_PLAYABLE in src/site/controls.ts`);
  for (const name of Object.keys(notPlayable)) if (!(name in registered)) problems.push(`${name} in NOT_PLAYABLE is gone`);
  for (const name of shown) if (!(name in playable)) problems.push(`the control ${name} is not in PLAYABLE`);

  for (const [name, one] of Object.entries(playable)) {
    if (shown.filter((other) => other === name).length !== 1) problems.push(`${name} is playable and has ${shown.includes(name) ? "more than one control" : "no control"}`);
    if (!css.replace(/@property[^{]*\{[^}]*\}/g, "").includes(`var(${name}`) && !components.includes(`var(${name}`) && !scripts.includes(`"${name}"`) && !(name in known)) problems.push(`no rule reads ${name}`);
    const first = known[name]?.initial, onRoot = declared(name);
    const own = one.values ? one.values[one.first] : `${one.first}${["ms", "deg"].includes(one.unit) ? one.unit : ""}`;
    const site = onRoot ?? first ?? "1";
    if (site !== own) problems.push(`${name} is ${site} on the site, and the panel begins with ${own}`);
    const words = controls.find(({ property }) => property === name);
    if (!one.values) {
      if (one.first < one.min || one.first > one.max) problems.push(`${name} begins outside its range`);
      if (words && (words.stands?.at(-1)[0] ?? -1) < one.max) problems.push(`${name} has no words for ${one.max}`);
      continue;
    }
    const named = Object.keys(words?.choices ?? {}).sort(), listed = Object.keys(one.values).sort();
    if (String(named) !== String(listed)) problems.push(`${name} lists ${listed}, and has words for ${named}`);
    const closed = known[name]?.values;
    if (closed && String([...closed].sort()) !== String(Object.values(one.values).sort())) problems.push(`${name} may be ${closed}, and the panel offers ${Object.values(one.values)}`);
    for (const value of Object.values(one.values)) for (const [, token] of value.matchAll(/var\((--[\w-]+)/g)) if (!new RegExp(`${token}\\s*:`).test(css)) problems.push(`${name} offers ${token}, which is no token`);
    for (const [, token] of css.matchAll(new RegExp(`(${name}-[\\w-]+):`, "g"))) if (!Object.values(one.values).includes(`var(${token})`)) problems.push(`${token} has no choice in ${name}`);
  }
  return [...new Set(problems)];
}

const now = { playable: PLAYABLE, notPlayable: NOT_PLAYABLE, groups: GROUPS, css };
const without = (one, name) => Object.fromEntries(Object.entries(one).filter(([key]) => key !== name));

test("every playable property has one control, and every control sets what the contract knows", () => {
  assert.deepEqual(controlProblems(now), []);
});

test("the comparison finds each kind of fault", () => {
  const finds = (fault, words) => assert.ok(controlProblems({ ...now, ...fault }).some((one) => one.includes(words)), words);
  finds({ playable: without(PLAYABLE, "--thejase-light-share") }, "the control --thejase-light-share is not in PLAYABLE");
  finds({ groups: GROUPS.filter(({ name }) => name !== "Sun") }, "--thejase-light-share is playable and has no control");
  finds({ css: `${css}\n@property --thejase-paper-fold { syntax: "<number>"; inherits: true; initial-value: 0 }` }, "--thejase-paper-fold is a property of the whole page without a control");
  finds({ playable: { ...PLAYABLE, "--thejase-paper-smell": { min: 0, max: 1, step: 1, first: 1 } } }, "no rule reads --thejase-paper-smell");
  finds({ css: css.replace("--thejase-light-share: 0.36;", "--thejase-light-share: 0.5;") }, "--thejase-light-share is 0.5 on the site");
});

const code = readFileSync(path.join(ROOT, "src/scripts/look.js"), "utf8");
const look = await import(`data:text/javascript,${encodeURIComponent(`const PLAYABLE = ${JSON.stringify(PLAYABLE)};\n${code}`)}`);

test("a look comes back the same from the page and from a link", () => {
  const chosen = { "--thejase-color-background": "#dfd2c8", "--thejase-paper-grain": "tooth", "--thejase-light-lowest": "30", "--thejase-duration-slow": "3000" };
  assert.deepEqual(look.readCss(look.cssOf(chosen)), chosen);
  assert.deepEqual(look.readLink(look.linkOf(chosen)), chosen);
  assert.match(look.cssOf(chosen), /@media \(prefers-reduced-motion:no-preference\)\{:root\{--thejase-duration-slow:3000ms\}\}/);
  assert.equal(look.cssOf({}), "");
});

test("a link can only bring what the list allows", () => {
  for (const bad of ["color-text:#fff", "z-open:9", "light-lowest:5", "light-lowest:46", "light-lowest:2e1", "lamp-height:220", "paper-grain:url(x)", "paper-grain:constructor", "color-background:red", "color-background:oklch(0.9 0.02 50)", "color-background:#fff", "elevation-high:21", "color-background:#fff}body{display:none", "x", ""])
    assert.deepEqual(look.readLink(bad), {}, bad);
  assert.deepEqual(look.readLink("parallax-reach:2,foiled-shine:0.5"), { "--thejase-stack-reach": "2", "--thejase-finish-shine": "0.5" }, "a link with the earlier names keeps its choices");
  assert.deepEqual(look.readCss(":root{--thejase-parallax-reach:2;--thejase-foiled-shine:0.5}"), { "--thejase-stack-reach": "2", "--thejase-finish-shine": "0.5" });
  assert.deepEqual(look.readLink("paper-grain:linen"), {}, "the look of the site is no choice");
});

test("a paper says what gets hard to read on it", () => {
  assert.equal(look.faultOf(0.01), "tooDark");
  assert.equal(look.faultOf(0.8), undefined);
  assert.equal(look.faultOf(0.97), "almostWhite");
});
