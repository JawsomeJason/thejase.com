import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const STRIPS = /\s*--thejase-paper-weave:\s*url\("data:[^"]*"\)[^;"]*url\("data:[^"]*"\)[^;"]*;?/;
const INK = /\s*--thejase-color-print:[^;}]*;?/;
/* A logo is printed while it rests on a tile. The strip at the side of a company page and the logos on white paper are not. */
const PRINTED_LOGO = /<li\b[^>]*\bclass="tile brand-surface\b/;

export const withoutUnusedPrint = (html) => (PRINTED_LOGO.test(html) ? html : [STRIPS, INK].reduce((left, one) => left.replace(new RegExp(one, "g"), ""), html));   // some pages carry the tokens twice

export const printProblems = (html) => {
  const isPrinted = PRINTED_LOGO.test(html);
  return Object.entries({ "strips of thread (--thejase-paper-weave)": STRIPS, "inks of the companies (--thejase-color-print)": INK })
    .filter(([, one]) => one.test(html) !== isPrinted)
    .map(([name]) => (isPrinted ? `a printed logo without the ${name}` : `carries the ${name}, and no logo on it is printed (scripts/printed-logos.mjs)`));
};

/** The strips of thread and the inks stand in the page itself, so that no logo waits for them. A page without a printed logo does not need them. */
export const printedLogos = {
  name: "printed-logos",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const dist = fileURLToPath(dir);
      for (const file of readdirSync(dist, { recursive: true }).filter((name) => name.endsWith(".html"))) {
        const before = readFileSync(path.join(dist, file), "utf8"), after = withoutUnusedPrint(before);
        if (after !== before) writeFileSync(path.join(dist, file), after);
      }
    },
  },
};
