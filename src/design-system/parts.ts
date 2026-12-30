import { getCollection } from "astro:content";
import type { AstroComponentFactory } from "astro/runtime/server/index.js";
import intent from "../content/design-system/intent.json";
import words from "../content/design-system/words.json";
import { COMPONENTS } from "./components.ts";
import { apiOf } from "./api.ts";

type Slug = keyof typeof COMPONENTS;

const ROOT = "/design-system/";
export const START = { name: words.name, address: ROOT };
export const REASONS = [{ slug: "intent", title: intent.title, address: `${ROOT}intent/` }];
export const CONTRIBUTING = [{ slug: "component-pages", title: words.writing.title, address: `${ROOT}component-pages/` }];
export const FOUNDATIONS = [{ slug: "color", title: words.color.title, address: `${ROOT}color/` }, { slug: "typography", title: words.typography.title, address: `${ROOT}typography/` }, { slug: "spacing", title: words.spacing.title, address: `${ROOT}spacing/` }, { slug: "motion", title: words.motion.title, address: `${ROOT}motion/` }, { slug: "shape", title: words.shape.title, address: `${ROOT}shape/` }, { slug: "materials", title: words.materials.title, address: `${ROOT}materials/` }, { slug: "icons", title: words.icons.title, address: `${ROOT}icons/` }, { slug: "tokens", title: words.tokens.title, address: `${ROOT}tokens/` }];

const sources = import.meta.glob<string>(["../{components,pages}/**/*.astro", "!../pages/design-system/**", "!../components/design-system/**"], { query: "?raw", import: "default", eager: true });
const sourceOf = (file: string) => sources[`../${file}`]!;
const examples = import.meta.glob<{ default: AstroComponentFactory }>("./examples/{button,film-player,page,tile}/*.astro", { eager: true });
const exampleSources = import.meta.glob<string>("./examples/*/*.astro", { query: "?raw", import: "default", eager: true });

const entries = await getCollection("designSystem");
export const PARTS = (Object.keys(COMPONENTS) as Slug[]).map((slug) => {
  const entry = entries.find(({ id }) => id === slug);
  if (!entry) throw new Error(`src/content/design-system/${slug}.yaml is missing`);
  return { slug, ...entry.data, address: `${ROOT}${slug}/` };
});

const withPageImports = (code: string) => code.replaceAll("../../../", "../").trim();
export const exampleOf = (slug: Slug, file: string) => {
  const at = `./examples/${slug}/${file}.astro`;
  if (!exampleSources[at]) throw new Error(`src/design-system/${at.slice(2)} is missing`);
  return { Example: examples[at]?.default, code: withPageImports(exampleSources[at]) };
};

export const apiOfPart = (slug: Slug) => apiOf(sourceOf(COMPONENTS[slug]));

const FORCED = { Hover: ":hover", Pressed: ":active", Focus: ":focus-visible" };
export const stateSheet = () => {
  const style = sourceOf(COMPONENTS.button).match(/<style is:global>([\s\S]*?)<\/style>/)![1]!;
  return Object.entries(FORCED).reduce((sheet, [name, state]) => sheet.replaceAll(state, `[data-state="${name}"]`), style.replaceAll("@media (hover: hover)", "@media all"));
};
