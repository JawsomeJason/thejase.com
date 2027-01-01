import { readFileSync } from "node:fs";
import path from "node:path";
import { cut, fillIn, solve, WINDOW } from "./css-value.mjs";
import { readCss } from "./read-css.mjs";

export const FILES = {
  tokens: "src/styles/thejase/tokens.css",
  contract: "src/styles/aspects/contract.css",
  relief: "src/styles/aspects/relief.css",
  formed: "src/styles/materials/formed.css",
  contact: "src/components/ContactForm.astro",
};
export const readFiles = (root) => Object.fromEntries(Object.entries(FILES).map(([key, file]) => [key, readFileSync(path.join(root, file), "utf8")]));

export const PAPER = { hex: "#f7e3ca", name: "linen" };
const OURS = "com.thejase";
const PREFIX = "--thejase-";

const NO_PLACE = {
  "ease-glide": "The format knows a cubic Bézier curve and no linear() curve with many stops.",
  "focus-ring": "The ring takes the color of the text around it, and the format has no currentcolor.",
  relief: "A flag that a style query reads. The format has no type for a word from a list. The shadows embossed and debossed show its two results.",
  elevation: "A parameter of one thing. The tokens for it are elevation.middle, elevation.high and dome.height.",
  surface: "A parameter of one thing, with no value of its own.",
  sheet: "A parameter of one thing, with no value of its own.",
  ambient: "A parameter of one thing.",
  "thing-wide": "The size of one thing. A script writes it.",
  "thing-tall": "The size of one thing. A script writes it.",
  "thing-turn": "A parameter of one thing.",
  finish: "A flag. A foil is a picture that follows the pointer, and the format has no type for it.",
  "finish-strength": "A parameter of one thing.",
  ink: "A flag. The foil and the hologram of a word follow the pointer, and the format has no type for them.",
  "relief-shape": "A flag. The shadow of a tile is a plateau.",
  "plateau-strength": "A parameter of one thing. The shadow of a tile has it.",
  "plateau-reach": "A parameter of one thing.",
  "printed-thinning": "A parameter of one word or drawing.",
  "paper-weave": "A picture of the raised threads, and the format has no type for a picture.",
  "hologram-shine": "A parameter of one word.",
  "hologram-depth": "A parameter of one word.",
  "hologram-grain": "A parameter of one word.",
  "hologram-edge": "A parameter of one word.",
  "lit-found": "It tells a script that a thing is lit.",
  "paper-hour": "It is light.color as a layer of CSS.",
  "paper-hills": "A switch. With 1, a script shows hills in the paper.",
};
const whyNoPlace = (short) => NO_PLACE[short] ?? (short.startsWith("paper-grain") ? "A picture of the paper, and the format has no type for a picture." : undefined);

const round = (value) => Number(value.toFixed(4)) || 0;
const pathOf = (name) => name.replace(/^(font-weight|[a-z]+)-/, "$1.");
const referTo = (value) => { const [, name] = /^var\(--thejase-([\w-]+)\)$/.exec(value) ?? []; return name && `{${pathOf(name)}}`; };
const families = (value) => value.split(",").map((family) => family.trim().replaceAll('"', ""));
const px = ({ value }) => ({ value: round(value), unit: "px" });
const paint = ({ rgb, alpha }) => {
  const components = rgb.map((part) => round(Math.min(1, Math.max(0, part))));
  return { colorSpace: "srgb", components, alpha: round(alpha), hex: `#${components.map((part) => Math.round(part * 255).toString(16).padStart(2, "0")).join("")}` };
};

function typographyOf(value, known) {
  const [weight, size, leading, family] = /^(?:(\S+) )?(\S+) \/ (\S+) (.+)$/.exec(value).slice(1);
  const high = solve(fillIn(leading, known)), wide = solve(fillIn(size, known));
  return {
    fontFamily: referTo(family) ?? families(family),
    fontSize: referTo(size) ?? dimension(size, known),
    fontWeight: weight ? referTo(weight) ?? Number(weight) : 400,
    letterSpacing: { value: 0, unit: "px" },
    lineHeight: referTo(leading) ?? round(high.unit ? high.value / wide.value : high.value),
  };
}

const dimension = (value, known) => {
  const [, amount, unit] = /^(-?[\d.]+)(px|rem)$/.exec(value) ?? [];
  return amount ? { value: Number(amount), unit } : px(solve(fillIn(value, known)));
};

const stopsOf = (value) => {
  const [, ...stops] = cut(/^radial-gradient\((.*)\)$/.exec(value)[1], /,/);
  return stops.map((stop, at) => {
    const [color, place] = cut(stop, /\s/);
    return { color: paint(solve(color)), position: place ? solve(place).value / 100 : at / (stops.length - 1) };
  });
};

function tokenOf(name, value, known) {
  const alias = referTo(value);
  if (name.startsWith("paper-light")) return { $type: "gradient", $value: alias ?? stopsOf(value), $description: "The light on the paper. It multiplies the colors under it. The format keeps only its stops, and the CSS beside it has its shape." };
  if (/^font-(?!weight)/.test(name)) return value.includes(" / ") ? { $type: "typography", $value: typographyOf(value, known) } : { $type: "fontFamily", $value: alias ?? families(value) };
  const found = solve(fillIn(value, known));
  if (found.rgb) return { $type: "color", $value: alias ?? paint(found) };
  if (found.unit === "px") return { $type: "dimension", $value: alias ?? dimension(value, known) };
  if (found.unit === "ms") return { $type: "duration", $value: alias ?? { value: found.value, unit: "ms" } };
  if (name.startsWith("font-weight")) return { $type: "fontWeight", $value: found.value };
  return { $type: "number", $value: alias ?? round(found.value), ...(found.unit && { $description: { em: "In em: a share of the size of the text.", deg: "In degrees." }[found.unit] }) };
}

const shadowOf = (value, known) => cut(fillIn(value, known), /,/).map((layer) => {
  const parts = cut(layer, /\s/);
  const inset = parts[0] === "inset" && Boolean(parts.shift());
  const [offsetX, offsetY, blur, spread, tint] = parts.length === 5 ? parts : [...parts.slice(0, 3), "0px", parts[3]];
  return { color: paint(solve(tint)), offsetX: px(solve(offsetX)), offsetY: px(solve(offsetY)), blur: px(solve(blur)), spread: px(solve(spread)), inset };
}).filter(({ color, offsetX, offsetY, blur, spread }) => color.alpha > 0 && [offsetX, offsetY, blur, spread].some(({ value }) => value));

export function designTokens(css) {
  const sheets = Object.fromEntries(Object.entries(css).map(([key, text]) => [key, readCss(key === "contact" ? /<style[^>]*>([\s\S]*)<\/style>/.exec(text)[1] : text)]));
  const plain = sheets.tokens.declarations.filter(({ name, within }) => name.startsWith(PREFIX) && !within.some((at) => at.startsWith("@media")));
  const registered = sheets.contract.blocks.filter(({ prelude }) => prelude.startsWith("@property --thejase-")).map(({ prelude }) => {
    const first = sheets.contract.declarations.find(({ name, within }) => name === "initial-value" && within.at(-1) === prelude);
    return { name: prelude.replace("@property ", ""), value: first?.value };
  });
  const known = Object.fromEntries([...registered, ...plain].filter(({ value }) => value).map(({ name, value }) => [name, value]));

  const all = {};
  const notInFormat = {};
  for (const { name, value } of [...plain, ...registered.filter(({ name }) => !plain.some((own) => own.name === name))]) {
    const short = name.slice(PREFIX.length);
    if (whyNoPlace(short)) { notInFormat[name] = { css: value ?? "", why: whyNoPlace(short) }; continue; }
    if (!short.includes("-")) throw new Error(`${name} belongs to no group of tokens. Give it a name with a group, or say in NO_PLACE why it is no token`);
    const token = tokenOf(short, value, known);
    const narrow = sheets.tokens.declarations.filter((other) => other.name === name && other.within.some((at) => at.startsWith("@media")));
    const own = {
      ...(value.replace(/var\(--[\w-]+\)/g, "").includes("(") && { css: value }),
      ...(narrow.length && { when: Object.fromEntries(narrow.map((other) => [other.within.find((at) => at.startsWith("@media")).replace("@media ", ""), other.value])) }),
    };
    const [group, key] = pathOf(short).split(".");
    (all[group] ??= {})[key] = { ...token, ...(Object.keys(own).length && { $extensions: { [OURS]: own } }) };
  }
  const { hex } = all.color.background.$value;
  if (hex !== PAPER.hex) throw new Error(`The paper is now ${hex}. Give it its name in PAPER in scripts/design-tokens.mjs, and run "pnpm figma:file" and "pnpm design:md"`);
  all.font.serif.$description = "Voice is the name of the site for the typeface Besley.";

  const rule = (sheet, selector, within = "") => {
    const found = sheets[sheet].declarations.filter((one) => one.within.at(-1) === selector && one.within.some((at) => at.includes(within)));
    if (!found.length) throw new Error(`${FILES[sheet]} has no rule "${selector}" ${within && `in "${within}"`}. A shadow of the tokens comes from it`);
    return Object.fromEntries(found.filter(({ value }) => value !== "inherit").map(({ name, value }) => [name, value]));
  };
  const relief = (kind, own, shape) => {
    const both = "style(--thejase-relief: embossed) or style(--thejase-relief: debossed)", drawn = { ...rule("relief", "::before", both), ...rule("relief", "::before", shape === "dome" ? "style(--thejase-relief-shape: dome)" : "style(--thejase-relief-shape: plain) or style(--thejase-relief-shape: plateau)") };
    return shadowOf(drawn["box-shadow"], { ...known, ...drawn, ...rule("relief", "::before", `style(--thejase-relief: ${kind})`), "--_relief-plateau": "0", ...(shape === "plateau" && rule("relief", "::before", "style(--thejase-relief-shape: plateau)")), ...own });
  };
  const field = { ...known, ...rule("formed", ".field"), "--thejase-relief-height": rule("contact", ":is(textarea, input)")["--thejase-relief-height"] };
  const button = { "--thejase-elevation": known["--thejase-dome-height"] };
  const shadows = {
    embossed: [`A thing that stands out of ${PAPER.name} paper, at dome.height, as a dome like a button, in the light of the scene.`, relief("embossed", button, "dome")],
    debossed: [`A thing that is pressed into ${PAPER.name} paper, at dome.height, as the hollow of a dome, in the light of the scene.`, relief("debossed", button, "dome")],
    tile: ["A tile of the wall while nobody touches it, at elevation.high, as the site draws it without a graphics card.", relief("embossed", { ...rule("formed", ".tile:not([data-open])") }, "plateau")],
    field: [`A field of a form, pressed into ${PAPER.name} paper.`, shadowOf(field["box-shadow"], field)],
  };
  all.shadow = Object.fromEntries(Object.entries(shadows).map(([name, [$description, $value]]) => [name, { $type: "shadow", $description, $value }]));

  return {
    $schema: "https://www.designtokens.org/schemas/2025.10/format.json",
    $description: `The design tokens of thejase.com. The build makes this file from the CSS of the site, so the CSS is the source. A fluid size is taken in a window of ${WINDOW.width} by ${WINDOW.height} px.`,
    $extensions: { [OURS]: { window: WINDOW, notInFormat } },
    ...all,
  };
}

export const listOf = (tokens) => Object.entries(tokens).filter(([group]) => !group.startsWith("$")).flatMap(([group, all]) => Object.entries(all).map(([key, token]) => ({ group, key, name: `${PREFIX}${group}-${key}`, ...token })));

export function resolve(tokens, value) {
  if (Array.isArray(value)) return value.map((one) => resolve(tokens, one));
  const [, group, key] = /^\{([^.]+)\.([^}]+)\}$/.exec(value) ?? [];
  if (group) return resolve(tokens, tokens[group][key].$value);
  return value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([name, one]) => [name, resolve(tokens, one)])) : value;
}

export const inPx = ({ value, unit }) => value * (unit === "rem" ? 16 : 1);
