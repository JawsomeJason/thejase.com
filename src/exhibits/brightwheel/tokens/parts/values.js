/* Reads the company's colors and type from the JSDoc in src/styles, so a change there reaches the suggestions. */

import { docs } from "./project.js";

export function valuesInStyles(name) {
  const found = [];
  for (const file of ["src/styles/colors.js", "src/styles/typography.js"]) {
    const block = docs[file].text.match(new RegExp(`const ${name}\\s*=\\s*\\{([^]*?)\\n\\}`))?.[1] ?? "";
    for (const m of block.matchAll(
      /(?:\/\*\*\s*((?:(?!\*\/)[^])*?)\s*\*\/\s*)?([\w$]+)\s*:\s*('[^'\n]*'|"[^"\n]*"|[\d.]+)/g,
    ))
      found.push({
        name: m[2],
        doc: (m[1] ?? "").replace(/\s*\n\s*\*\s?/g, "\n"),
        value: m[3].replace(/['"]/g, ""),
        type: /^['"]/.test(m[3]) ? "string" : "number",
        file,
      });
  }
  return found;
}

export const GROUPS = ["colors", "fontSizes", "fontWeights"];
export const groupFor = (prop) =>
  /^font-size$/.test(prop)
    ? "fontSizes"
    : /^font-weight$/.test(prop)
      ? "fontWeights"
      : /color|^(background|border(-(top|right|bottom|left))?|outline|fill|stroke|box-shadow|text-shadow)$/.test(prop)
        ? "colors"
        : "";
