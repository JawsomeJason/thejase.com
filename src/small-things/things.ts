import coverData from "./marble.jpg?inline";
import cover from "./marble.jpg?url";
import filmData from "./marble.mp4?inline";
import film from "./marble.mp4?url";
import license from "../assets/fonts/OFL.txt?raw";
import { labels } from "../site/words.ts";
import lcars from "../styles/lcars.css?raw";
import lcarsScript from "./lcars.js?raw";

const files = import.meta.glob<string>("./code/*.html", { query: "?raw", import: "default", eager: true });
const fontData = import.meta.glob<string>("../assets/fonts/lcars/*.woff2", { query: "?inline", import: "default", eager: true });
const LCARS_FONTS = `Resume Narrow is Antonio, cut down. Copyright (c) 2011-12, vernon adams (vern@newtypography.co.uk), with Reserved Font Names 'Antonio'.
Resume Text is Lato, cut down. Copyright (c) 2011-2015 by tyPoland Lukasz Dziedzic (http://www.typoland.com/) with Reserved Font Name "Lato".`;

export interface Thing {
  slug: string;
  name: keyof typeof labels.table.names;
  does: string;
  enlargingStyle: string;
  forStage?: (html: string) => string;
  more?: { text: string; href: string };
  penExtras?: { html?: string; css?: string };
}

const DOES = labels.table.does;

/** Small things are little ideas or parts of an interface. */
export const THINGS: Thing[] = [
  { slug: "knob", name: "knob", does: DOES.knob, enlargingStyle: "--dial-size:min(21rem,100vw - 2.5rem)" },
  { slug: "pull-menu", name: "menu", does: DOES.menu, enlargingStyle: "inline-size:8rem;font-size:5rem" },
  { slug: "bump", name: "bump", does: DOES.bump, enlargingStyle: "--bump-word:min(5.5rem,16vw);inline-size:min(38rem,100%);block-size:min(21rem,55vw);font-size:1.5rem" },
  { slug: "foil", name: "foil", does: DOES.foil, enlargingStyle: "inline-size:min(36rem,100%);font-size:6rem" },
  { slug: "corner", name: "corner", does: DOES.corner, enlargingStyle: "inline-size:min(34rem,100%);min-block-size:19rem;font-size:1.125rem" },
  {
    slug: "frame", name: "frame", does: DOES.frame, enlargingStyle: "--stay-top:0px;margin:0;font-size:1.125rem",
    forStage: (html) => `<div class="scrolls" tabindex="0" role="region" aria-label="${labels.table.frame.region}">${html}</div>`,
    penExtras: { css: "body { place-content: start center; padding-block-end: 60vh }" },
  },
  { slug: "lcars", name: "lcars", does: DOES.lcars, enlargingStyle: "inline-size:min(40rem,100%)", more: { text: labels.table.lcars, href: "/resume-lcars/" } },
  { slug: "button-color", name: "color", does: DOES.color, enlargingStyle: "font-size:1.5rem" },
  { slug: "offline-chat", name: "chat", does: DOES.chat, enlargingStyle: "inline-size:100%", more: { text: labels.table.liveChat, href: "/labs/live-chat/" } },
  {
    slug: "film-player", name: "film", does: DOES.film, enlargingStyle: "inline-size:100%",
    forStage: (html) => html.replace(filmData, film).replace(coverData, cover).replace(/<b>.*?<\/b> <span>.*?<\/span>/, `<b>${labels.table.film.title}</b>`),
  },
  {
    slug: "strip", name: "strip", does: DOES.strip, enlargingStyle: "position:absolute;inset:calc(50% - 3.5rem) 0 auto auto",
    forStage: (html) => `<div class="window"><p>${labels.table.thisPage}</p>${html.replace("#next", "../knob/").replace("Next page", labels.table.names.knob)}</div>`,
    penExtras: { html: "<p>The strip waits at the right side.</p>" },
  },
];

const PEN_BODY = `body {
  display: grid;
  grid-template-columns: minmax(0, auto);
  place-content: center;
  min-block-size: 100vh;
  box-sizing: border-box;
  margin: 0;
  padding: 2rem;
  background: #fff;
  color: #161616;
  font-family: system-ui, sans-serif;
}`;

const outdent = (text: string) => text.replace(/^ {2}/gm, "").trimEnd();

const lcarsStyleWith = (fonts: Record<string, string>) => {
  const face = (family: string, weight: number, file: string) =>
    `@font-face { font-family: "${family}"; font-weight: ${weight}; src: url("${fonts[`../assets/fonts/lcars/${file}-${weight}.woff2`]}") format("woff2") }`;
  const faces = [face("Resume Narrow", 700, "resume-narrow"), face("Resume Narrow", 400, "resume-narrow"), face("Resume Text", 400, "resume-text")];
  return `${lcars}\n/*\n${LCARS_FONTS}\n\n${license.slice(license.indexOf("This Font Software")).trim()}\n*/\n${faces.join("\n")}`.replace(/^(?=.)/gm, "  ");
};

export function codeOf(slug: string, fonts = fontData) {
  const file = files[`./code/${slug}.html`]?.trimEnd().replace("marble.mp4", filmData).replace("marble.jpg", coverData).replace('  @import "lcars.css";', () => lcarsStyleWith(fonts)).replace("  // lcars.js", () => lcarsScript.trimEnd().replace(/^(?=.)/gm, "  "));
  const [, html, css] = file?.match(/^([\s\S]*?)\n<style>\n([\s\S]*?)<\/style>/) ?? [];
  if (!file || !html || !css) throw new Error(`src/small-things/code/${slug}.html needs markup and a style block`);
  const script = file.match(/<script type="module">\n([\s\S]*?)<\/script>/)?.[1] ?? "";
  return { file, html, css, script };
}

export function partsOf({ slug, name, enlargingStyle, forStage = (html) => html, penExtras = {} }: Thing) {
  const { file, html, css, script } = codeOf(slug);
  const title = labels.table.names[name];
  const by = `${title}, by ${labels.name}. https://thejase.com/labs/${slug}/ MIT`;
  return {
    title, css, script,
    source: `<!-- ${by} -->\n${file}`,
    stage: forStage(html.replace(/^(?:<!--[\s\S]*?-->\n)*<(\w+)/, (_, tag) => `<${tag} style="${enlargingStyle}"`)),
    pen: {
      title,
      html: [`<!-- ${by} -->`, penExtras.html, html].filter(Boolean).join("\n"),
      css: [`/* ${by} */`, PEN_BODY, penExtras.css, outdent(css)].filter(Boolean).join("\n\n"),
      js: script && `// ${by}\n${outdent(script)}`,
      editors: script ? "111" : "110",
      layout: "left",
      css_prefix: "neither",
    },
  };
}

