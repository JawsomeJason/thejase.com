import coverData from "./marble.jpg?inline";
import cover from "./marble.jpg?url";
import filmData from "./marble.mp4?inline";
import film from "./marble.mp4?url";
import license from "../assets/fonts/OFL.txt?raw";
import { labels } from "../site/words.ts";
import { byFoot, placeEvenly, placeInOrder, heightOf, type Placed } from "./place.ts";
import lcars from "../styles/lcars.css?raw";
import hologramCss from "../styles/aspects/hologram-ink.css?raw";
import hologramScript from "../scripts/materials/hologram.js?raw";
import tokens from "../styles/thejase/tokens.css?raw";
import { putIn } from "./shared/put-in.js";
import inter from "../assets/fonts/brands/inter.woff2?url";

const files = import.meta.glob<string>("./code/*.html", { query: "?raw", import: "default", eager: true });
const react = import.meta.glob<string>("./react/*.tsx", { query: "?raw", import: "default", eager: true });
const shared = import.meta.glob<string>("./shared/*.js", { query: "?raw", import: "default", eager: true });
const materials = import.meta.glob<string>(["../styles/materials/*.css", "../styles/aspects/*.css"], { query: "?raw", import: "default", eager: true });
/** A copied file has no script for the materials and no tokens, so the notes stay here and the values go along. The ground has no color: the page of the visitor shows through. */
const materialOf = (name: string) => {
  const css = (materials[`../styles/materials/${name}`] ?? materials[`../styles/aspects/${name}`]!).replace(/ *\/\*[\s\S]*?\*\/\n?/g, "\n").replace(/\n{2,}/g, "\n").trim();
  const values = tokens.match(/^ *--thejase-[\w-]+: [^;]+;/gm)!.map((line) => line.trim()).filter((line, at, all) => {
    const token = line.split(":")[0]!;
    return token !== "--thejase-color-background" && css.includes(`var(${token})`) && all.findIndex((other) => other.startsWith(`${token}:`)) === at;
  });
  return values.length ? `@layer base { :root { ${values.join(" ")} } }\n${css}` : css;
};
const fontData = import.meta.glob<string>("../assets/fonts/lcars/*.woff2", { query: "?inline", import: "default", eager: true });
export const fontFiles = import.meta.glob<string>("../assets/fonts/lcars/*.woff2", { query: "?url", import: "default", eager: true });
const LCARS_FONTS = `Resume Narrow is Antonio, cut down. Copyright (c) 2011-12, vernon adams (vern@newtypography.co.uk), with Reserved Font Names 'Antonio'.
Resume Text is Lato, cut down. Copyright (c) 2011-2015 by tyPoland Lukasz Dziedzic (http://www.typoland.com/) with Reserved Font Name "Lato".`;

/** The hologram is there to be read, so it keeps its notes. */
const PARTS: Record<string, string> = { "hologram-ink.css": hologramCss, "hologram.js": hologramScript.replace(/^export /gm, "") };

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
  copiesReact?: true;
  lesson?: true;
  ownCode?: string;
}

const DOES = labels.table.does;

/** Our own function knows the forecast of the first place. The copied file does without it. */
export const withFirstWeather = (html: string) => html.replace(/<details(?=[^>]* class="weather")/, '<details data-first="/api/weather"');

/** Small things are little ideas or parts of an interface. */
export const THINGS: Thing[] = [
  { slug: "thermostat", name: "thermostat", does: DOES.thermostat, size: [24, 24], phoneSize: [70, 70], enlargingStyle: "--thejase-thermostat-size:min(19rem,100vw - 2.5rem)" },
  { slug: "pull-menu", name: "menu", does: DOES.menu, size: [27, 16.1], phoneSize: [90, 53], enlargingStyle: "--thejase-pull-size:min(1.5rem,(100vw - 3rem) / 24.5)" },
  { slug: "weather-card", name: "weather", does: DOES.weather, size: [27, 16.6], phoneSize: [84, 50], enlargingStyle: "--thejase-weather-size:min(3.6rem,10vw);inline-size:min(38rem,100%);block-size:min(21rem,55vw);font-size:1.5rem", forStage: withFirstWeather },
  { slug: "foil", name: "foil", does: DOES.foil, size: [29, 18.8], phoneSize: [78, 51], enlargingStyle: "inline-size:min(36rem,100%);font-size:6rem" },
  { slug: "hologram", name: "hologram", does: DOES.hologram, size: [29, 13], phoneSize: [88, 38], enlargingStyle: "max-inline-size:100%;font-size:min(9rem,22vw)" },
  { slug: "task-card", name: "task", does: DOES.task, size: [23, 12.5], phoneSize: [84, 44], enlargingStyle: "font-size:min(1.375rem,4.4vw)" },
  { slug: "headings", name: "headings", does: DOES.headings, size: [26, 24.6], phoneSize: [86, 81.4], enlargingStyle: "inline-size:min(32rem,100%)", copiesReact: true },
  {
    slug: "frame", name: "frame", does: DOES.frame, size: [30, 14], phoneSize: [88, 46], enlargingStyle: "--thejase-stay-top:0px;margin:0;font-size:1.125rem",
    forStage: (html) => `<div class="scrolls" tabindex="0" role="region" aria-label="${labels.table.frame.region}">${html}</div>`,
    penExtras: { css: "body { place-content: start center; padding-block-end: 60vh }" },
  },
  { slug: "keyboard", name: "keyboard", does: DOES.keyboard, size: [46, 21], phoneSize: [54, 81], enlargingStyle: "inline-size:100%" },
  { slug: "lcars", name: "lcars", does: DOES.lcars, size: [26, 16.3], phoneSize: [100, 60.6], enlargingStyle: "inline-size:min(40rem,100%)", more: { text: labels.table.lcars, href: "/resume-lcars/" } },
  { slug: "button-color", name: "color", does: DOES.color, size: [20, 14.8], phoneSize: [80, 60], enlargingStyle: "font-size:1.5rem" },
  { slug: "invite", name: "invite", does: DOES.invite, size: [27, 16.2], phoneSize: [88, 62], enlargingStyle: "inline-size:30rem" },
  {
    slug: "film-player", name: "film", does: DOES.film, size: [19, 12], phoneSize: [66, 41], enlargingStyle: "inline-size:100%",
    forStage: (html) => html.replace(filmData, film).replace(coverData, cover).replace(/<b>.*?<\/b> <span>.*?<\/span>/, `<b>${labels.table.film.title}</b>`),
  },
  { slug: "answer-questions", name: "answer", does: DOES.answer, size: [27, 24], phoneSize: [88, 80], enlargingStyle: "font-size:min(1.125rem,4vw)", more: { text: labels.table.liveChat, href: "/labs/live-chat/" } },
  { slug: "raised-button", name: "raised", does: DOES.raised, size: [18, 18], phoneSize: [64, 64], enlargingStyle: "font-size:min(1.375rem,5.4vw)", lesson: true },
  { slug: "globe", name: "globe", does: DOES.globe, size: [18, 18], phoneSize: [64, 64], enlargingStyle: "--thejase-globe-size:min(26rem,100vw - 7rem)" },
  {
    slug: "strip", name: "strip", does: DOES.strip, size: [17, 9.4], phoneSize: [88, 46], enlargingStyle: "position:absolute;inset:calc(50% - 3.5rem) 0 auto auto",
    forStage: (html) => `<div class="window"><p>${labels.table.thisPage}</p>${html.replace("#next", "../thermostat/").replace("Next page", labels.table.names.thermostat)}</div>`,
    penExtras: { html: "<p>The strip waits at the right side.</p>" },
  },
];

const ON_THE_TABLE: Thing["name"][] = ["thermostat", "menu", "weather", "raised", "globe", "keyboard", "invite", "task", "answer", "foil", "hologram", "lcars"];
const PAIR: [string, string] = ["foil", "hologram"];
export const TABLE_THINGS = THINGS.filter(({ name }) => ON_THE_TABLE.includes(name));
export const OTHER_THINGS = THINGS.filter(({ name }) => !ON_THE_TABLE.includes(name));

const NAME_HEIGHT = 4.6;
const PHONE_NAME_HEIGHT = 15;
const boxesOf = (things: Thing[]) => things.map(({ name, size: [width, height] }) => ({ name, width, height: height + NAME_HEIGHT }));

const layouts = new Map<string, ReturnType<typeof findLayout>>();

/** The home page and Labs show the same things, so their places are worked out once in a build. */
export function layOut(things: Thing[]) {
  const key = things.map(({ name }) => name).join();
  if (!layouts.has(key)) layouts.set(key, findLayout(things));
  return layouts.get(key)!;
}

function findLayout(things: Thing[]) {
  const wide = placeEvenly(boxesOf(things), { width: 100, gap: 4.4, nameHeight: NAME_HEIGHT, heading: { width: 29, height: 18 }, pair: PAIR }).toSorted(byFoot);
  const inOrder = wide.map(({ name }) => things.find((thing) => thing.name === name)!);
  const middle = placeEvenly(boxesOf(inOrder), { width: 64, gap: 4, nameHeight: NAME_HEIGHT, heading: { width: 32, height: 20 }, pair: PAIR }, { isOrdered: true });
  const phone = placeInOrder(inOrder.map(({ name, phoneSize: [width, height] }) => ({ name, width, height: height + PHONE_NAME_HEIGHT })), { width: 100, gap: 4 });
  const styleOf = (kind: string, { x, y }: Placed) => `--thejase-table-${kind}-along:${x.toFixed(1)};--thejase-table-${kind}-down:${y.toFixed(1)}`;
  return {
    things: inOrder,
    styles: inOrder.map((_, at) => [styleOf("wide", wide[at]!), styleOf("middle", middle[at]!), styleOf("phone", phone[at]!)].join(";")),
    style: `--thejase-table-wide-height:${heightOf(wide).toFixed(1)}%;--thejase-table-middle-height:${(heightOf(middle) / 0.64).toFixed(1)}%;--thejase-table-phone-height:${heightOf(phone).toFixed(1)}%`,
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

export function codeOf(slug: string, fonts = fontData, sheetOf = materialOf, text = files[`./code/${slug}.html`] ?? "") {
  const file = putIn(text, (part) => PARTS[part] ?? shared[`./shared/${part}`] ?? sheetOf(part)).trimEnd().replace("marble.mp4", filmData).replace("marble.jpg", coverData).replace('  @import "lcars.css";', () => lcarsStyleWith(fonts));
  const [, html, css] = file?.match(/^([\s\S]*?)\n<style>\n([\s\S]*?)<\/style>/) ?? [];
  if (!file || !html || !css) throw new Error(`src/small-things/code/${slug}.html needs markup and a style block`);
  const script = file.match(/<script type="module">\n([\s\S]*?)<\/script>/)?.[1] ?? "";
  return { file, html, css, script };
}

export function frameOf(slug: string, title: string, style = "") {
  const markup = codeOf(slug).file.replace("<div", '<div style="inline-size:100%;min-block-size:100vh;font-size:calc(100vw / 24);background:none"');
  const page = `<!doctype html><html lang="en"><title>${title}</title><meta name="viewport" content="width=device-width"><style>
@font-face { font-family: "Inter"; font-weight: 100 900; src: url("${inter}") format("woff2") }
<\/style><body style="--thejase-font-sans:Inter,system-ui,sans-serif;margin:0;font-family:var(--thejase-font-sans)"><main>${markup}</main>`;
  return `<iframe class="page-frame" title="${title}"${style && ` style="${style}"`} srcdoc="${page.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}"></iframe>`;
}

export function partsOf({ slug, name, enlargingStyle, forStage = (html) => html, penExtras = {}, copiesReact, ownCode }: Thing) {
  const { file, html, css, script } = codeOf(slug, fontData, materialOf, ownCode);
  const title = labels.table.names[name];
  const by = `${title}, by ${labels.name}. https://thejase.com/labs/${slug}/ MIT`;
  if (copiesReact) return { title, css: "", script: "", source: `// ${by}\n${react[`./react/${slug}.tsx`]!.trimEnd()}`, lang: "tsx" as const, stage: frameOf(slug, labels.table.headings, enlargingStyle), pen: undefined };
  return {
    title, script,
    /* The page has the materials of the site already. A second copy makes the browser match each of their rules twice. */
    css: codeOf(slug, fontData, () => "", ownCode).css,
    source: `<!-- ${by} -->\n${file}`,
    lang: "html" as const,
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
