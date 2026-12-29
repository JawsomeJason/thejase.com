import path from "node:path";
import { fileURLToPath } from "node:url";
import { readCss, readSources } from "./check-tokens.mjs";

const TOKENS = "src/styles/thejase/tokens.css";
const SITE = /^src\/(?:components|pages|styles)\/.*\.(?:astro|css)$/;
const NOT_THE_SITE = /^src\/(?:components\/labs|styles\/(?:labs|tokens|components)|pages\/labs\/live-chat)\/|^src\/styles\/(?:site|base|reset|utilities|layers|lcars)\.css$|^src\/styles\/thejase\/(?:tokens|fonts|print)\.css$|^src\/pages\/resume-lcars|^src\/components\/table\/Lcars/;
const SPACE = /^(?:margin|padding)(?:-|$)|^(?:row-|column-)?gap$/;
const CORNER = /radius$/;
const BORDER = /^(?:border|outline)(?:-(?:block|inline)(?:-(?:start|end))?)?(?:-width)?$/;
const TIMED = /^(?:transition|animation)(?:-(?:duration|delay))?$/;
const TIME = /(?<![\w.#-])(\d*\.?\d+)(ms|s)\b/g;
const EASING = /cubic-bezier\([^)]*\)|(?<![\w-])linear\((?:[^()]|\([^()]*\))*\)/g;
const LENGTH = /(?<![\w.#-])(\d*\.?\d+)(px|rem|em|pt)\b/g;
const PX = { px: 1, rem: 16, em: 16, pt: 4 / 3 };
const GROUPS = {
  "font-size": "text",
  "line-height": "leading",
  "letter-spacing": "tracking",
  "font-weight": "font-weight",
};

const stepsOf = (css) => [...css.replace(/@media[^{]*\{[^{}]*\}/g, "").matchAll(/(--thejase-(text|leading|tracking|font-weight|spacing|radius|line|duration)-[\w-]+):\s*(-?[\d.]+)(rem|px|em|ms)?;/g)]
  .map(([, name, group, value, unit]) => ({ name, group, value: Number(value) * (group === "tracking" ? 1 : PX[unit] ?? 1) }));

function rawValues(property, value) {
  const typed = value.replace(/var\((?:[^()]|\([^()]*\))*\)/g, "").replace(/env\([^)]*\)/g, "");
  if (SPACE.test(property)) return [...typed.matchAll(LENGTH)].map(([raw, number, unit]) => ({ raw, group: "spacing", value: number * PX[unit] }));
  if (property === "font") {
    const [before = "", after = ""] = typed.split("/");
    return [
      ...[...before.matchAll(LENGTH)].map(([raw, number, unit]) => ({ raw, group: "text", value: number * PX[unit] })),
      ...[...before.matchAll(/(?:^|\s)(\d{3})(?=\s|$)/g)].map(([, raw]) => ({ raw, group: "font-weight", value: Number(raw) })),
      ...[...after.matchAll(/^\s*(\d*\.?\d+)(rem|px)?(?=\s)/g)].map(([, number, unit]) => ({ raw: number + (unit ?? ""), group: "leading", value: unit ? 1.5 : Number(number) })),
    ];
  }
  if (CORNER.test(property)) return [...typed.matchAll(LENGTH)].map(([raw, number, unit]) => ({ raw, group: "radius", value: number * PX[unit] }));
  if (BORDER.test(property)) return [...typed.matchAll(LENGTH)].map(([raw, number, unit]) => ({ raw, group: "line", value: number * PX[unit] }));
  if (TIMED.test(property)) {
    const alone = value.replace(/calc\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, "");
    return [
      ...[...alone.matchAll(TIME)].map(([raw, number, unit]) => ({ raw, group: "duration", value: number * (unit === "s" ? 1000 : 1) })).filter((time) => time.value > 1),
      ...[...alone.matchAll(EASING)].map(([raw]) => ({ raw, group: "ease" })),
    ];
  }
  const group = GROUPS[property];
  if (!group) return [];
  if (group === "text") return [...typed.matchAll(LENGTH)].map(([raw, number, unit]) => ({ raw, group, value: number * PX[unit] }));
  return [...typed.matchAll(/^\s*(-?\d*\.?\d+)(rem|px|em)?\s*$/g)].filter(([, number]) => Number(number) !== 0).map(([raw, number]) => ({ raw: raw.trim(), group, value: Number(number) }));
}

const sheetsOf = (file, text) => (file.endsWith(".css") ? [{ css: text, before: 0 }] : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((found) => ({ css: found[1], before: text.slice(0, found.index).split("\n").length - 1 })));

export function stepProblems(files) {
  const steps = stepsOf(files[TOKENS] ?? "");
  return Object.entries(files).filter(([file]) => SITE.test(file) && !NOT_THE_SITE.test(file)).flatMap(([file, text]) => {
    const lines = text.split("\n");
    return sheetsOf(file, text).flatMap(({ css, before }) => readCss(css).declarations.flatMap(({ name, value, line, within }) => {
      if (within.some((outer) => /^@media print/.test(outer))) return [];
      const at = line + before;
      const reason = lines[at - 1]?.match(/\/\* no-token:(.*?)\*\//)?.[1];
      if (reason !== undefined) return reason.trim() ? [] : [`${file}:${at}: no-token needs a reason`];
      return rawValues(name, value).filter(({ raw }) => parseFloat(raw) !== 0).map(({ raw, group, value: size }) => {
        const nearest = steps.filter((step) => step.group === group).toSorted((one, other) => Math.abs(one.value - size) - Math.abs(other.value - size))[0];
        const step = group === "ease" ? "The easings are --thejase-ease-glide and --thejase-ease-overshoot" : `The nearest step is ${nearest?.name}`;
        return `${file}:${at}: ${name} has the raw value ${raw}. ${step}. Use it, or end the line with /* no-token: the reason */.`;
      });
    }));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = [...new Set(stepProblems(readSources(path.join(import.meta.dirname, ".."))))];
  if (problems.length) {
    console.error(`step check failed, ${problems.length} problem(s):\n${problems.map((line) => `  ${line}`).join("\n")}`);
    process.exitCode = 1;
  } else console.log("step check passed");
}
