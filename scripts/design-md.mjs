import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { designTokens, inPx, listOf, PAPER, readFiles, resolve } from "./design-tokens.mjs";

const ROOT = path.join(import.meta.dirname, "..");
export const FILE = "DESIGN.md";
const REPOSITORY = "https://github.com/JawsomeJason/thejase.com/blob/master/";
const OURS = "com.thejase";
const CATEGORY = { color: "colors", spacing: "spacing", radius: "rounded" };
const FACES = { Voice: "Besley" };
const SERIF_TITLES = ["page-title", "title", "heading"];

const short = (value) => String(Number(value.toFixed(2)));
const hexOf = ({ hex, alpha }) => hex + (alpha < 1 ? Math.round(alpha * 255).toString(16).padStart(2, "0") : "");
const sizeOf = ({ value, unit }) => `${value}${unit}`;
const linkOf = (value) => { const [, group, key] = /^\{(.+)\.(.+)\}$/.exec(value) ?? []; return group && `"{${CATEGORY[group]}.${key}}"`; };
const entry = (name, fields) => [`  ${name}:`, ...Object.entries(fields).map(([field, value]) => `    ${field}: ${value}`)];

export const templateNow = () => readFileSync(path.join(import.meta.dirname, "design-md/template.md"), "utf8");
export const tokensNow = () => designTokens(readFiles(ROOT));

/** DESIGN.md, in the version "alpha" of its format: https://github.com/google-labs-code/design.md */
export function designMd(tokens, template) {
  const all = listOf(tokens);
  const at = (name) => {
    const [group, key] = name.split(".");
    if (!tokens[group]?.[key]) throw new Error(`scripts/design-md/template.md or design-md.mjs names ${name}, and there is no such token`);
    return tokens[group][key];
  };
  const px = (name) => `${short(inPx(resolve(tokens, at(name).$value)))}px`;
  const group = (name, write) => all.filter((token) => token.group === name).map(({ key, $value }) => `  ${key}: ${linkOf($value) ?? write($value)}`);
  const button = (ground, ink, side) => ({ ...(ground && { backgroundColor: `"{colors.${ground}}"` }), textColor: `"{colors.${ink}}"`, typography: '"{typography.control}"', rounded: '"{rounded.full}"', height: px("size.control"), padding: `0 ${px(side)}` });
  const front = [
    "version: alpha",
    "name: thejase.com",
    `description: "The design system of thejase.com: ${PAPER.name} paper, near-black text, and one light that makes all shades."`,
    "colors:",
    '  primary: "{colors.text}"',
    ...group("color", (value) => `"${hexOf(value)}"`),
    "typography:",
    ...all.filter(({ $type }) => $type === "typography").flatMap(({ key, $value }) => {
      const { fontFamily, fontSize, fontWeight, lineHeight } = resolve(tokens, $value);
      return entry(key, { fontFamily: fontFamily.map((face) => FACES[face] ?? face).join(", "), fontSize: sizeOf(fontSize), fontWeight, lineHeight, ...(SERIF_TITLES.includes(key) && { letterSpacing: `${at("tracking.tight").$value}em` }) });
    }),
    "rounded:",
    ...group("radius", sizeOf),
    "spacing:",
    ...group("spacing", sizeOf),
    "motion:",
    ...["fast", "normal", "slow"].flatMap((key) => entry(key, { duration: sizeOf(at(`duration.${key}`).$value), ...(key === "fast" && { timingFunction: "ease" }) })),
    "components:",
    ...entry("button-primary", button("on-brand", "brand", "spacing.md")),
    ...entry("button-secondary", button("brand", "on-brand", "spacing.md")),
    ...entry("button-tertiary", button(undefined, "on-brand", "spacing.sm")),
    ...entry("tile", { backgroundColor: '"{colors.background}"', rounded: '"{rounded.tile}"' }),
    ...entry("field", { backgroundColor: '"{colors.background}"', textColor: '"{colors.text}"', typography: '"{typography.text}"', rounded: '"{rounded.lg}"', height: "48px", padding: `${px("spacing.sm")} ${px("spacing.md")}` }),
  ].join("\n");
  const layerOf = ({ color: { components, alpha }, offsetX, offsetY, blur, spread, inset }) => `${inset ? "inset " : ""}${[offsetX, offsetY, blur, spread].map(({ value }) => `${short(value)}px`).join(" ")} rgb(${components.map((part) => Math.round(part * 255)).join(" ")} / ${short(alpha)})`;
  const fill = {
    paper: () => PAPER.name,
    px,
    file: (name) => REPOSITORY + name,
    raw: (name) => String(at(name).$value),
    hex: (name) => hexOf(at(name).$value),
    percent: (name) => short(at(name).$value * 100),
    css: (name) => at(name).$extensions[OURS].css,
    when: (name) => Object.values(at(name).$extensions[OURS].when)[0],
    glide: () => tokens.$extensions[OURS].notInFormat["--thejase-ease-glide"].css,
    shadow: (name) => at(`shadow.${name}`).$value.map(layerOf).join(",\n  "),
  };
  return `---\n${front}\n---\n${template.replace(/\{\{(\w+)(?::([\w./-]+))?\}\}/g, (_, kind, name) => fill[kind](name))}`;
}

/** The file is a download too, so a link has to work outside of the repository. */
export function linkProblems(text) {
  const prose = text.replace(/^```[\s\S]*?^```/gm, "");
  const links = [
    ...[...prose.matchAll(/\]\(\s*<?([^)\s>]*)|^\s*\[[^\]]+\]:\s*<?([^\s>]+)|\b(?:href|src)="([^"]*)"/gm)].map(([, inline, reference, html]) => inline ?? reference ?? html),
    ...[...prose.matchAll(/`(@[^\s`]+\.\w+(?:#[^\s`]*)?)`/g)].map(([, link]) => link),
  ];
  return links.flatMap((link) => {
    if (!/^(?:https?:\/\/|#)/.test(link)) return [`${FILE} links to "${link}", which leads nowhere from a download. Write {{file:path/in/the/repository}} in scripts/design-md/template.md.`];
    const name = link.startsWith(REPOSITORY) && link.slice(REPOSITORY.length).split("#")[0];
    return name && !existsSync(path.join(ROOT, name)) ? [`${FILE} links to ${name}, and the repository has no such file.`] : [];
  });
}

export function designMdProblems(found, wanted) {
  const lines = found.split("\n"), other = wanted.split("\n");
  const at = other.findIndex((line, number) => line !== lines[number]);
  return found === wanted ? [] : [`${FILE}, line ${at + 1}: it has "${lines[at] ?? ""}", and the code says "${other[at] ?? ""}". Run "pnpm design:md" and commit ${FILE}. Its words are in scripts/design-md/template.md.`];
}

if (import.meta.main) {
  const wanted = designMd(tokensNow(), templateNow());
  if (process.argv.includes("--check")) {
    const found = readFileSync(path.join(ROOT, FILE), "utf8");
    const problems = [...designMdProblems(found, wanted), ...linkProblems(found)];
    console.log(problems.join("\n") || "DESIGN.md: ok");
    process.exitCode = problems.length ? 1 : 0;
  } else writeFileSync(path.join(ROOT, FILE), wanted);
}
