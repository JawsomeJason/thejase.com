import type { AstroComponentFactory } from "astro/runtime/server/index.js";
import { COMPANIES, wordsOf, type Company } from "./words.ts";

interface Exhibit {
  default: AstroComponentFactory;
  /** The @font-face rules it needs in the document. */
  fonts?: string;
  /** The large picture of its first screen. When the exhibit stands first, the page loads this picture early. */
  firstPicture?: string;
  /** The height it asks for on a phone, in px. */
  height?: number;
  /** It plays by itself, so its window gets controls. */
  hasStory?: boolean;
  /** It can show one of the six brands, so its window gets their tabs. */
  hasBrands?: boolean;
}

const doors = import.meta.glob<Exhibit>("../exhibits/*/*/index.astro");

export const HOME_PAGE = "home-page";

for (const door of Object.keys(doors)) {
  const [company, flow] = door.split("/").slice(2) as [Company, string];
  if (!COMPANIES.includes(company)) throw new Error(`${door} belongs to no company`);
  if (flow !== HOME_PAGE && !wordsOf(company).projects.some(({ id }) => id === flow)) throw new Error(`${door} belongs to no project of ${company}`);
}

const doorOf = (company: Company, flow: string) => `../exhibits/${company}/${flow}/index.astro`;
export const hasExhibit = (company: Company, flow: string) => doorOf(company, flow) in doors;
export const exhibitOf = (company: Company, flow: string) => doors[doorOf(company, flow)]!();

/** The font rules of several exhibits, each once. */
export const fontsOf = async (exhibits: { company: Company; flow: string }[]) =>
  [...new Set((await Promise.all(exhibits.map(({ company, flow }) => exhibitOf(company, flow)))).flatMap(({ fonts }) => fonts ?? []))].join("\n");
