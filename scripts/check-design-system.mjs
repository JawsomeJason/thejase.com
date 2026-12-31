import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { apiOf } from "../src/design-system/api.ts";
import { COMPONENTS as WITH_PAGE, PART_OF } from "../src/design-system/components.ts";

const COMPONENTS = "src/components/";
const WORDS = "src/content/design-system/";
const EXAMPLES = "src/design-system/examples/";
const REGISTRY = "src/design-system/components.ts";
const NOT_IN_SYSTEM = /^src\/components\/(?:table|labs|design-system)\//;
const PARTS_OF_COMPONENTS = Object.keys(PART_OF).map((file) => `src/${file}`);

export function systemFiles(root) {
  const under = (folder) => readdirSync(path.join(root, folder), { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)));
  return Object.fromEntries([...under(COMPONENTS), ...under(WORDS), ...under(EXAMPLES)].map((file) => [file, readFileSync(path.join(root, file), "utf8")]));
}

export function systemProblems(files) {
  const names = Object.keys(files);
  const pages = new Map(Object.entries(WITH_PAGE).map(([slug, file]) => [slug, `src/${file}`]));
  const problems = [];
  for (const file of names.filter((name) => name.startsWith(COMPONENTS) && !NOT_IN_SYSTEM.test(name)))
    if (![...pages.values(), ...PARTS_OF_COMPONENTS].includes(file)) problems.push(`${file} has no page in the design system. Add it to COMPONENTS in ${REGISTRY} and write ${WORDS}<name>.yaml. If it is a part of a component, add it to PART_OF.`);
  for (const file of PARTS_OF_COMPONENTS) if (!files[file]) problems.push(`${file} is a part of a component and is gone. Take it out of PART_OF in ${REGISTRY}.`);
  for (const [slug, file] of pages) {
    if (!files[file]) { problems.push(`The page ${slug} shows ${file}, which is gone.`); continue; }
    try { apiOf(files[file]); } catch (error) { problems.push(`${file}: ${error.message}`); }
    const words = files[`${WORDS}${slug}.yaml`];
    if (!words) { problems.push(`${WORDS}${slug}.yaml is missing.`); continue; }
    const named = ["stage", ...[...words.matchAll(/^ {2}(?:-| ) file: ([\w-]+)$/gm)].map(([, name]) => name)];
    const there = names.filter((name) => name.startsWith(`${EXAMPLES}${slug}/`) && name.endsWith(".astro")).map((name) => path.basename(name, ".astro"));
    const onSite = words.match(/pages: \{([^}]*)/)?.[1] ?? "";
    for (const name of named) if (!there.includes(name) && !onSite.includes(`${name}:`)) problems.push(`The page ${slug} names the example ${name}, and ${EXAMPLES}${slug}/${name}.astro is gone.`);
    for (const name of there) if (!named.includes(name)) problems.push(`${EXAMPLES}${slug}/${name}.astro stands on no page.`);
  }
  for (const name of names.filter((name) => name.startsWith(WORDS) && name.endsWith(".yaml")))
    if (!pages.has(path.basename(name, ".yaml"))) problems.push(`${name} describes no component.`);
  return problems;
}

const OWN = /^src\/(?:design-system|components\/design-system|pages\/design-system|content\/design-system)\//;
const SITE = /^src\/(?:components|pages|scripts|styles|site)\//;
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function unusedParts(sources) {
  const site = Object.entries(sources).filter(([file]) => SITE.test(file) && !OWN.test(file));
  const problems = [];
  for (const file of Object.values(WITH_PAGE)) {
    const name = path.basename(file, ".astro");
    const others = site.filter(([other]) => other !== `src/${file}`).map(([, text]) => text).join("\n");
    const calls = [...others.matchAll(new RegExp(`<${name}\\b((?:=>|"[^"]*"|\\{(?:[^{}]|\\{[^{}]*\\})*\\}|[^>"{}])*)>`, "g"))].map(([, attributes]) => attributes);
    if (!calls.length) { problems.push(`No page of the site uses ${name}.`); continue; }
    const passed = (prop, value = "") => calls.some((call) => new RegExp(`(?:^|\\s)${escaped(prop)}(?=[\\s=/]|$)${value && `=${escaped(value)}`}`).test(call));
    const { props, slots, properties } = apiOf(sources[`src/${file}`]);
    const spread = calls.some((call) => call.includes("{..."));
    for (const { name: prop, type, fallback } of props) {
      if (!passed(prop) && !spread) problems.push(`No page of the site passes the prop ${prop} of ${name}.`);
      for (const [value] of type.matchAll(/"[^"]*"/g))
        if (value === `"${fallback}"` ? !calls.some((call) => !new RegExp(`\\s${escaped(prop)}=`).test(call)) : !passed(prop, value) && !others.includes(`data-${prop}=${value}`) && !(passed(prop, "{") && others.includes(value)))
          problems.push(`No page of the site uses ${prop}=${value} of ${name}.`);
    }
    for (const { name: slot } of slots) if (slot !== "default" && !others.includes(`slot="${slot}"`)) problems.push(`No page of the site fills the slot ${slot} of ${name}.`);
    for (const { name: property } of properties) if (!others.includes(`${property}:`)) problems.push(`No page of the site sets ${property} of ${name}.`);
  }
  const all = site.map(([, text]) => text).join("\n");
  const isRead = (token) => new RegExp(`var\\(${token}\\b(?!-)|getPropertyValue\\("${token}"\\)|number\\("${token}"\\)`).test(all);
  /* --x-one is a choice of --x, when the site reads --x and its value is another --x-…: only one of them is in use at a time. */
  const isChoice = (token) => { const of = all.match(/^ *(--[\w-]+): var\(\1-[\w-]+\);/gm)?.map((line) => line.trim().split(":")[0]).find((name) => token.startsWith(`${name}-`)); return Boolean(of) && isRead(of); };
  for (const [, token] of sources["src/styles/thejase/tokens.css"].matchAll(/^\s+(--thejase-[\w-]+):/gm))
    if (!isRead(token) && !isChoice(token)) problems.push(`No page of the site uses the token ${token}.`);
  return [...new Set(problems)].map((problem) => `${problem} Use it, or take it out.`);
}
