import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseFig } from "openfig-core";
import { designTokens, readFiles } from "./design-tokens.mjs";
import { figmaPlan } from "./figma-file/plan.mjs";

const ROOT = path.join(import.meta.dirname, "..");
export const FILE = "public/design-system/thejase-design-system.fig";
const MADE_FROM = "scripts/figma-file/made-from.json";
const REPAIR = `Run "pnpm figma:file" and commit ${FILE} and ${MADE_FROM}.`;
const OPENED_FORMAT = "58124a09b4c9bf194ace";

const hash = (data) => createHash("sha256").update(data).digest("hex").slice(0, 20);
export const madeFrom = (root = ROOT) => Object.fromEntries(["draw.js", "plan.mjs", "package-lock.json"].map((name) => [name, hash(readFileSync(path.join(root, "scripts/figma-file", name)))]));

const idOf = ({ sessionID, localID }) => `${sessionID}:${localID}`;
const rgba = ({ r, g, b, a }) => [r, g, b, a];

export async function readFig(data) {
  const { nodes, rawChunks } = await parseFig(new Uint8Array(data));
  const names = new Map(nodes.map(({ guid, name }) => [idOf(guid), name]));
  const kind = (type) => nodes.filter((node) => node.styleType === type);
  return {
    format: hash(rawChunks[0]),
    variables: nodes.filter(({ type }) => type === "VARIABLE").map(({ name, variableResolvedType: type, variableDataValues, codeSyntax }) => {
      const { alias, colorValue, textValue, floatValue } = variableDataValues.entries[0].variableData.value;
      return { name, type, ...(alias ? { alias: names.get(idOf(alias.guid)) } : { value: colorValue ? rgba(colorValue) : textValue ?? floatValue }), css: codeSyntax.entries[0].value.slice(4, -1) };
    }),
    texts: kind("TEXT").map(({ name, fontName: { family, style }, fontSize, lineHeight }) => ({ name, family, style, size: fontSize, percent: lineHeight.value * 100 })),
    effects: kind("EFFECT").map(({ name, effects }) => ({ name, layers: effects.map(({ type, offset, radius, spread, color }) => ({ inset: type === "INNER_SHADOW", x: offset.x, y: offset.y, blur: radius, spread, color: rgba(color) })) })),
  };
}

const isSame = (one, other) => (typeof one === "number" ? Math.abs(one - other) < 0.001 : one && typeof one === "object" ? Object.keys(one).length === Object.keys(other ?? {}).length && Object.keys(one).every((key) => isSame(one[key], other[key])) : one === other);

export function differences(plan, found) {
  const wanted = {
    variables: plan.variables.map(({ scopes, ...one }) => one),
    texts: plan.texts.map(({ variable, ...one }) => one),
    effects: plan.effects,
  };
  return Object.entries(wanted).flatMap(([kind, list]) => {
    const real = new Map(found[kind].map((one) => [one.name, one])), known = new Set(list.map(({ name }) => name));
    return [
      ...list.filter((one) => !isSame(one, real.get(one.name))).map((one) => `${one.name}: the code says ${JSON.stringify(one)}, the file has ${JSON.stringify(real.get(one.name)) ?? "nothing"}`),
      ...found[kind].filter(({ name }, at) => !known.has(name) || found[kind].findIndex((one) => one.name === name) !== at).map(({ name }) => `${name}: the file has it, and the code does not or only once`),
    ];
  });
}

export async function figmaFileProblems({ plan, file, record, now, opened = OPENED_FORMAT }) {
  const found = await readFig(file);
  const stale = [
    ...differences(plan, found),
    ...Object.entries(now).filter(([name, sum]) => record[name] !== sum).map(([name]) => `scripts/figma-file/${name} changed after the file was made`),
  ].map((problem) => `${problem}. ${REPAIR}`);
  return found.format === opened ? stale : [...stale, `The .fig has a format that nobody has opened in Figma. Drag it into Figma, and when it opens, set OPENED_FORMAT in scripts/check-figma-file.mjs to "${found.format}".`];
}

export const planNow = () => figmaPlan(designTokens(readFiles(ROOT)));
export async function check() {
  if (![FILE, MADE_FROM].every((name) => existsSync(path.join(ROOT, name)))) return [`${FILE} is missing. ${REPAIR}`];
  return figmaFileProblems({ plan: planNow(), file: readFileSync(path.join(ROOT, FILE)), record: JSON.parse(readFileSync(path.join(ROOT, MADE_FROM), "utf8")), now: madeFrom() });
}

if (import.meta.main) {
  const problems = await check();
  for (const problem of problems) console.error(problem);
  console.log(problems.length ? `figma file: ${problems.length} problems` : "figma file: ok");
  process.exitCode = problems.length ? 1 : 0;
}
