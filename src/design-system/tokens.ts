import words from "../content/design-system/words.json";
import tokens from "../styles/thejase/tokens.css?raw";

const { groups } = words.tokens;
type Group = keyof typeof groups;
const kinds = (Object.keys(groups) as Group[]).toSorted((one, other) => other.length - one.length);

const plain = tokens.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{[^{}]*\}/g, "");
const all = [...plain.matchAll(/(--thejase-([\w-]+)):\s*([^;]+);/g)].map(([, name = "", rest = "", value = ""]) => ({
  name,
  value: value.replace(/^linear\(.*\)$/, "linear(…)"),
  group: kinds.find((kind) => rest === kind || rest.startsWith(`${kind}-`)) ?? "other",
}));

const valueOf = (name: string): string => all.find((token) => token.name === name)?.value ?? "";
const inPx = (value: string) => value.replace(/([\d.]+)rem/g, (_, rem) => `${Number(rem) * 16} px`).replace(/([\d.]+)px/g, "$1 px");
export const sizeOf = (name: string) => { const value = valueOf(name); const [, least, most] = value.match(/^clamp\(([\d.]+)rem,.*?([\d.]+)rem\)$/) ?? []; if (/^[\d.]+ms$/.test(value)) return value.replace("ms", " ms"); return least ? `${Number(least) * 16} to ${Number(most) * 16} px` : /^[\d.]+(?:rem|px)$/.test(value) ? inPx(value) : ""; };
export const numbersOf = (style: string) => {
  const parts = [...valueOf(style).matchAll(/var\((--thejase-(text|leading|font-weight)-[\w-]+)\)|(\d{3}) ([\d.]+rem) \/ ([\d.]+rem)/g)];
  if (parts[0]?.[3]) return [inPx(parts[0][4]!), inPx(parts[0][5]!), parts[0][3]!];
  const of = (kind: string) => valueOf(parts.find(([, , found]) => found === kind)?.[1] ?? "");
  return [sizeOf(parts.find(([, , found]) => found === "text")![1]!), of("leading"), of("font-weight") || "400"];
};

/** The curve of an easing in a square of 100 by 100. */
export const easingPath = (name: string) => {
  const stops = [...(tokens.match(new RegExp(`${name}:\\s*linear\\(([^;]*)\\);`))?.[1] ?? "").split(",")].map((stop) => stop.trim().split(/\s+/));
  return stops.map(([y, x], at) => `${at ? "L" : "M"} ${x ? parseFloat(x) : (100 * at) / (stops.length - 1)} ${100 - 100 * Number(y)}`).join(" ");
};

export const TOKEN_GROUPS = (Object.keys(groups) as Group[]).map((group) => ({ id: group, title: groups[group], tokens: all.filter((token) => token.group === group) })).filter(({ tokens }) => tokens.length > 0);
