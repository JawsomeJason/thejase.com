import { WINDOW } from "../css-value.mjs";
import { inPx, listOf, resolve } from "../design-tokens.mjs";

// OpenPencil 0.19.0 writes a variable without a scope as one with every scope. So a token that no field of Figma takes stays out of the file.
const SCOPES = { color: ["ALL_FILLS", "STROKE_COLOR"], font: ["FONT_FAMILY"], text: ["FONT_SIZE"], spacing: ["GAP", "WIDTH_HEIGHT"], size: ["WIDTH_HEIGHT"], container: ["WIDTH_HEIGHT"], radius: ["CORNER_RADIUS"], line: ["STROKE_FLOAT"], stroke: ["STROKE_FLOAT"] };
const STYLES = { 400: "Regular", 500: "Medium", 600: "SemiBold" };
const FACES = { Voice: "Besley" };
const OF_THE_SYSTEM = "ui-monospace";

const round = (value) => Number(value.toFixed(4));
const nameIn = (value) => { const [, group, key] = /^\{([^.]+)\.(.+)\}$/.exec(value) ?? []; return group && `${group}/${key}`; };
const rgba = ({ components, alpha }) => [...components, alpha];
const face = ([first]) => FACES[first] ?? first;
const VALUE = { color: (value) => ["COLOR", rgba(value)], dimension: (value) => ["FLOAT", round(inPx(value))], number: (value) => ["FLOAT", value], fontFamily: (value) => ["STRING", face(value)] };

export function figmaPlan(tokens) {
  const all = listOf(tokens);
  return {
    title: "The design system of thejase.com",
    says: "This file is made from the code of thejase.com, and the code is the source, as it is for the tokens at https://thejase.com/design-system/tokens.json.",
    sizes: `radius/full is larger than any part, so that its ends are round. A size that follows the window, such as radius/tile, has its value for a window of ${WINDOW.width} by ${WINDOW.height} px.`,
    pill: inPx(tokens.size.control.$value),
    variables: all.filter(({ group, $type }) => SCOPES[group] && VALUE[$type]).map(({ group, key, name, $type, $value }) => {
      const [type, value] = VALUE[$type](resolve(tokens, $value));
      const alias = nameIn($value);
      return { name: `${group}/${key}`, type, ...(alias ? { alias } : { value }), scopes: SCOPES[group], css: name };
    }),
    texts: all.filter(({ $type }) => $type === "typography").map(({ key, $value }) => {
      const { fontFamily, fontSize, fontWeight, lineHeight } = resolve(tokens, $value);
      return { name: `text/${key}`, family: face(fontFamily), style: STYLES[fontWeight], size: round(inPx(fontSize)), percent: round(lineHeight * 100), variable: nameIn($value.fontSize) };
    }).filter(({ family }) => family !== OF_THE_SYSTEM),
    // Figma paints the last layer on top, and CSS the first one.
    effects: all.filter(({ $type }) => $type === "shadow").map(({ key, $value }) => ({ name: `shadow/${key}`, layers: $value.map(({ inset, offsetX, offsetY, blur, spread, color }) => ({ inset, x: inPx(offsetX), y: inPx(offsetY), blur: inPx(blur), spread: inPx(spread), color: rgba(color) })).reverse() })),
  };
}
