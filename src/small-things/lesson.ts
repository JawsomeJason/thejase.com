import type { MarkdownInstance } from "astro";

interface Step { part: string; title: string; says: string; turns?: true; without?: true }

const steps = Object.entries(import.meta.glob<MarkdownInstance<Step>>("../content/raised-button/*.md", { eager: true })).sort(([one], [other]) => one.localeCompare(other)).map(([, step]) => step);

const PART_LAYER = /^ {2}@layer (\w+) \{\n[\s\S]*?^ {2}\}\n/gm;

export function lessonOf(file: string) {
  const inside = (name: string) => file.slice(file.indexOf(`<${name}`) + 1, file.lastIndexOf(`</${name}>`)).replace(/^[^>]*>\n/, "");
  const html = file.slice(0, file.indexOf(`<${"style"}`)), css = inside("style"), script = inside("script");
  const parts = [...css.matchAll(PART_LAYER)].map(([code, name]) => ({ name: name!, code }));
  const rest = css.replace(PART_LAYER, "");
  const known = steps.map(({ frontmatter }) => frontmatter.part).filter((part) => part !== "limits");
  if (parts.map(({ name }) => name).join() !== known.join()) throw new Error(`lesson: the file has the layers ${parts.map(({ name }) => name)}, and the text explains ${known}`);

  const sheet = (code: string, more = "") => `<${"style"}${more}>\n${code}</${"style"}>`;
  const GROUND = "body { margin: 0; display: grid; place-content: center; min-block-size: 100vh; background: #f1f0ef }";
  const frame = (upTo: string, { style = "", more = "", change = (code: string) => code, word = true } = {}) => {
    const last = parts.findIndex(({ name }) => name === upTo);
    const used = parts.slice(0, last + 1).map(({ name, code }) => sheet(change(code), ` data-part="${name}"`)).join("\n");
    const markup = html.replace('class="lamp-button"', `class="lamp-button" style="${style}"`).replace(">Press<", word ? ">Press<" : ' aria-label="Press"><');
    return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${upTo}</title>${sheet(GROUND)}${sheet(rest)}${used}${sheet(more)}${markup}<script type="module">${script}</script></html>`;
  };
  const asForced = (code: string) => code.replace("(forced-colors: active)", "all");
  const NO_SHADES = "body, .lamp-scene, .lamp-button::before { background: #fff !important; box-shadow: none !important }";
  return {
    steps: steps.map(({ frontmatter: step, Content }) => ({
      ...step,
      Content,
      code: parts.find(({ name }) => name === step.part)?.code.replace(/^ {2}/gm, "").trimEnd(),
      frames: step.part === "limits"
        ? [frame("borders"), frame("borders", { more: ".lamp-scene { --lamp-x: 40; --lamp-y: 100 }" }), frame("borders", { word: false, more: ".lamp { display: none } .lamp-scene { --elevation: 2 } .lamp-button { inline-size: 7em }" }), frame("borders", { word: false, change: asForced, more: ".lamp { display: none } .lamp-scene { --elevation: 2 } .lamp-button { inline-size: 7em }" })]
        : [frame(step.part, { style: step.turns ? "--thing-turn: -20deg" : "", change: step.without ? asForced : undefined, more: step.part === "paper" ? ".lamp { display: none }" : step.without ? NO_SHADES : "" })],
    })),
  };
}
