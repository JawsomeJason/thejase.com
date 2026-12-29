import coverData from "./marble.jpg?inline";
import cover from "./marble.jpg?url";
import filmData from "./marble.mp4?inline";
import film from "./marble.mp4?url";
import license from "../assets/fonts/OFL.txt?raw";
import { labels } from "../site/words.ts";
import { placeForTwoTables, placeInOrder, heightOf, type Placed } from "./place.ts";
import lcars from "../styles/lcars.css?raw";
import lcarsScript from "./lcars.js?raw";

const files = import.meta.glob<string>("./code/*.html", { query: "?raw", import: "default", eager: true });
const fontData = import.meta.glob<string>("../assets/fonts/lcars/*.woff2", { query: "?inline", import: "default", eager: true });
export const fontFiles = import.meta.glob<string>("../assets/fonts/lcars/*.woff2", { query: "?url", import: "default", eager: true });
const LCARS_FONTS = `Resume Narrow is Antonio, cut down. Copyright (c) 2011-12, vernon adams (vern@newtypography.co.uk), with Reserved Font Names 'Antonio'.
Resume Text is Lato, cut down. Copyright (c) 2011-2015 by tyPoland Lukasz Dziedzic (http://www.typoland.com/) with Reserved Font Name "Lato".`;

export interface Thing {
  slug: string;
  name: keyof typeof labels.table.names;
  does: string;
  /** The width and the height on the table, in hundredths of its width, without the name. */
  size: [number, number];
  phoneSize: [number, number];
  enlargingStyle: string;
  forStage?: (html: string) => string;
  more?: { text: string; href: string };
  penExtras?: { html?: string; css?: string };
}

const DOES = labels.table.does;

/** Small things are little ideas or parts of an interface. */
export const THINGS: Thing[] = [
  { slug: "knob", name: "knob", does: DOES.knob, size: [24, 24], phoneSize: [56, 56], enlargingStyle: "--dial-size:min(21rem,100vw - 2.5rem)" },
  { slug: "pull-menu", name: "menu", does: DOES.menu, size: [8, 8], phoneSize: [24, 24], enlargingStyle: "inline-size:8rem;font-size:5rem" },
  { slug: "bump", name: "bump", does: DOES.bump, size: [27, 16.6], phoneSize: [75, 45], enlargingStyle: "--bump-word:min(5.5rem,16vw);inline-size:min(38rem,100%);block-size:min(21rem,55vw);font-size:1.5rem" },
  { slug: "foil", name: "foil", does: DOES.foil, size: [28, 18.6], phoneSize: [78, 51], enlargingStyle: "inline-size:min(36rem,100%);font-size:6rem" },
  { slug: "corner", name: "corner", does: DOES.corner, size: [23, 14], phoneSize: [74, 41], enlargingStyle: "inline-size:min(34rem,100%);min-block-size:19rem;font-size:1.125rem" },
  {
    slug: "frame", name: "frame", does: DOES.frame, size: [30, 14], phoneSize: [88, 46], enlargingStyle: "--stay-top:0px;margin:0;font-size:1.125rem",
    forStage: (html) => `<div class="scrolls" tabindex="0" role="region" aria-label="${labels.table.frame.region}">${html}</div>`,
    penExtras: { css: "body { place-content: start center; padding-block-end: 60vh }" },
  },
  { slug: "lcars", name: "lcars", does: DOES.lcars, size: [26, 15], phoneSize: [100, 58], enlargingStyle: "inline-size:min(40rem,100%)", more: { text: labels.table.lcars, href: "/resume-lcars/" } },
  { slug: "button-color", name: "color", does: DOES.color, size: [20, 14.8], phoneSize: [80, 60], enlargingStyle: "font-size:1.5rem" },
  { slug: "offline-chat", name: "chat", does: DOES.chat, size: [27, 14.4], phoneSize: [98, 51], enlargingStyle: "inline-size:100%", more: { text: labels.table.liveChat, href: "/labs/live-chat/" } },
  {
    slug: "film-player", name: "film", does: DOES.film, size: [19, 12], phoneSize: [66, 41], enlargingStyle: "inline-size:100%",
    forStage: (html) => html.replace(filmData, film).replace(coverData, cover).replace(/<b>.*?<\/b> <span>.*?<\/span>/, `<b>${labels.table.film.title}</b>`),
  },
  {
    slug: "strip", name: "strip", does: DOES.strip, size: [17, 9.4], phoneSize: [88, 46], enlargingStyle: "position:absolute;inset:calc(50% - 3.5rem) 0 auto auto",
    forStage: (html) => `<div class="window"><p>${labels.table.thisPage}</p>${html.replace("#next", "../knob/").replace("Next page", labels.table.names.knob)}</div>`,
    penExtras: { html: "<p>The strip waits at the right side.</p>" },
  },
];

const HOME: Thing["name"][] = ["knob", "menu", "bump", "foil", "corner", "frame", "lcars", "film"];
export const HOME_THINGS = THINGS.filter(({ name }) => HOME.includes(name));

const NAME_HEIGHT = 4.6;
const PHONE_NAME_HEIGHT = 15;
const boxesOf = (things: Thing[]) => things.map(({ name, size: [width, height] }) => ({ name, width, height: height + NAME_HEIGHT }));

export function layOut(things: Thing[]) {
  const middleTable = { width: 64, gap: 2.2, nameHeight: NAME_HEIGHT, heading: { width: 32, height: 20 } };
  const wide = placeForTwoTables(boxesOf(things.slice(0, 2)), boxesOf(things.slice(2)), { width: 100, gap: 2.2, nameHeight: NAME_HEIGHT, heading: { width: 29, height: 18 } }, middleTable);
  const inOrder = wide.map(({ name }) => things.find((thing) => thing.name === name)!);
  const middle = placeInOrder(boxesOf(inOrder), middleTable);
  const phone = placeInOrder(inOrder.map(({ name, phoneSize: [width, height] }) => ({ name, width, height: height + PHONE_NAME_HEIGHT })), { width: 100, gap: 4, nameHeight: PHONE_NAME_HEIGHT, heading: { width: 0, height: 0 } });
  const styleOf = (kind: string, { x, y }: Placed) => `--_${kind}-along:${x.toFixed(1)};--_${kind}-down:${y.toFixed(1)}`;
  return {
    things: inOrder,
    styles: inOrder.map((_, at) => [styleOf("wide", wide[at]!), styleOf("middle", middle[at]!), styleOf("phone", phone[at]!)].join(";")),
    style: `--_wide-height:${heightOf(wide).toFixed(1)}%;--_middle-height:${(heightOf(middle) / 0.64).toFixed(1)}%;--_phone-height:${heightOf(phone).toFixed(1)}%`,
  };
}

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

export const tableSheet = () => `@layer components {\n${[codeOf("lcars", fontFiles), codeOf("strip"), codeOf("button-color")].map(({ css }) => css).join("\n")}}`;
