import { compiledContent, frontmatter } from "./lesson.md";
import twoShapes from "./two-shapes.svg?raw";

type Control = { kind: "one" | "press" | "color" } | { kind: "off"; shadow: string } | { kind: "number"; of: string; min: number; max: number; step: number } | { kind: "turn"; min: number; max: number; step: number };
interface Step { part: string; scene?: "three"; pressed?: true; turned?: true; without?: true; controls?: Control[]; reads?: { of: "side" | "contrast" | "plain" | "depth"; button: number }[] }

/** What each step runs, in the order of lesson.md, which has the words. */
const STEPS: Step[] = [
  { part: "paper" },
  { part: "light", scene: "three", controls: [{ kind: "one" }], reads: [0, 1, 2].map((button) => ({ of: "side" as const, button })) },
  { part: "dome", controls: ["foot", "near", "away"].map((shadow) => ({ kind: "off" as const, shadow })) },
  { part: "press", pressed: true, controls: [{ kind: "number", of: "--press", min: 1, max: 6, step: 0.5 }], reads: [{ of: "depth", button: 0 }] },
  { part: "words", controls: [{ kind: "color" }, { kind: "number", of: "--words-apart", min: 0, max: 0.2, step: 0.01 }, { kind: "press" }], reads: (["contrast", "plain"] as const).map((of) => ({ of, button: 0 })) },
  { part: "turn", turned: true, controls: [{ kind: "turn", min: -40, max: 40, step: 1 }] },
  { part: "borders", without: true },
  { part: "limits" },
];

const plain = (html: string) => html.replace(/<[^>]*>/g, "").trim();
const points = (html = "") => [...html.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, point]) => point!.trim());

function wordsOf(html: string, { part, controls = [], reads = [] }: Step) {
  const [body, ...more] = html.split(/<h3[^>]*>/), under = Object.fromEntries(more.map((one) => one.split("</h3>") as [string, string]));
  const tips = points(under.Controls).map((point) => { const [, label, tip] = point.match(/^<strong>(.*?)\.<\/strong>\s*([\s\S]*)$/) ?? []; return { label: plain(label ?? ""), tip: tip ?? "" }; }), numbers = points(under.Numbers).map(plain);
  const [title, text] = body!.split("</h2>") as [string, string];
  if (tips.length !== controls.length || tips.some(({ label }) => !label)) throw new Error(`lesson.md: "${plain(title)}" needs ${controls.length} points under "### Controls", each like "- **Name.** What it does."`);
  if (numbers.length !== reads.length) throw new Error(`lesson.md: "${plain(title)}" needs ${reads.length} points under "### Numbers"`);
  if (!under["In the frame"]) throw new Error(`lesson.md: "${plain(title)}" has no "### In the frame"`);
  return {
    part, title: plain(title), says: plain(under["In the frame"]),
    html: text.replace(/<img[^>]*src="\/two-shapes"[^>]*>/, (image) => twoShapes.replace("<svg ", `<svg role="img" aria-label="${image.match(/alt="([^"]*)"/)![1]}" `)),
    controls: controls.map((control, at) => ({ ...control, ...tips[at]! })), reads: reads.map((one, at) => ({ ...one, label: numbers[at]! })),
  };
}

export const { intro, useThisPart, publicLesson, colors } = frontmatter as { intro: string; useThisPart: string; publicLesson: string; colors: Record<string, string> };
const texts = (await compiledContent()).split(/<h2[^>]*>/).slice(1);
if (texts.length !== STEPS.length) throw new Error(`lesson.md has ${texts.length} headings with ##, and the lesson has ${STEPS.length} steps`);
const steps = STEPS.map((step, at) => ({ ...step, ...wordsOf(texts[at]!, step) }));

const PART_LAYER = /^ {2}@layer (\w+) \{\n[\s\S]*?^ {2}\}\n/gm;
const TURN = -20;

export function lessonOf(file: string) {
  const inside = (name: string) => file.slice(file.indexOf(`<${name}`) + 1, file.lastIndexOf(`</${name}>`)).replace(/^[^>]*>\n/, "");
  const html = file.slice(0, file.indexOf(`<${"style"}`)), css = inside("style"), script = inside("script");
  const parts = [...css.matchAll(PART_LAYER)].map(([code, name]) => ({ name: name!, code }));
  const rest = css.replace(PART_LAYER, "");
  const known = steps.map(({ part }) => part).filter((part) => part !== "limits");
  if (parts.map(({ name }) => name).join() !== known.join()) throw new Error(`lesson: the file has the layers ${parts.map(({ name }) => name)}, and the text explains ${known}`);

  const sheet = (code: string, more = "") => `<${"style"}${more}>\n${code}</${"style"}>`;
  const GROUND = "body { margin: 0; display: grid; place-content: center; min-block-size: 100vh; background: #e4e0d7 }";
  const BUTTON = /<button class="raised-button" type="button">Press<\/button>/;
  const three = `<div class="three">${[-110, 0, 110].map((at) => `<button class="raised-button" type="button" style="--button-x: ${at}">Press</button>`).join("")}</div>`;
  const THREE = ".light-scene { inline-size: 24em } .three { display: flex; gap: 24px } .three > .raised-button { inline-size: 86px; padding-inline: 0 } .three.as-one > .raised-button { --button-x: 0 !important }";
  const frame = (upTo: string, { style = "", state = "", more = "", change = (code: string) => code, word = true, isThree = false } = {}) => {
    const last = parts.findIndex(({ name }) => name === upTo);
    const used = parts.slice(0, last + 1).map(({ name, code }) => sheet(change(code), ` data-part="${name}"`)).join("\n");
    const button = isThree ? three : `<button class="raised-button" type="button"${state}${style && ` style="${style}"`}${word ? "" : ' aria-label="Press"'}>${word ? "Press" : ""}</button>`;
    return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${upTo}</title>${sheet(GROUND)}${sheet(rest)}${used}${sheet((isThree ? "" : ".raised-button { font-size: 1.35em } ") + more + (isThree ? THREE : ""))}${html.replace(BUTTON, button)}<script type="module">${script}</script></html>`;
  };
  const asForced = (code: string) => code.replace("(forced-colors: active)", "all");
  const NO_SHADES = "body, .light-scene, .raised-button::before { background: #fff !important; box-shadow: none !important }";
  return {
    turn: TURN,
    steps: steps.map((step) => ({
      ...step,
      code: parts.find(({ name }) => name === step.part)?.code.replace(/^ {2}/gm, "").trimEnd(),
      frames: step.part === "limits"
        ? [frame("borders"), frame("borders", { more: ".light-scene { --light-x: 30; --light-y: 100 }" }), frame("borders", { word: false, more: ".light-dot { display: none } .raised-button { inline-size: 7em }" }), frame("borders", { word: false, more: ".light-dot { display: none } .raised-button { inline-size: 7em; border: 2px solid }" })]
        : [frame(step.part, { style: step.turned ? `--thing-turn: ${TURN}deg` : "", state: step.pressed ? ' aria-pressed="true"' : "", change: step.without ? asForced : undefined, more: step.part === "paper" ? ".light-dot { display: none }" : step.without ? NO_SHADES : "", isThree: step.scene === "three" })],
    })),
  };
}
