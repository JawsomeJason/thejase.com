import { fontsOf, HOME_PAGE } from "./exhibits.ts";
import { COMPANIES } from "./words.ts";

export async function companiesIn(html: string) {
  const named = (pattern: RegExp) => {
    const found = new Set([...html.matchAll(pattern)].map(([, company]) => company));
    return COMPANIES.filter((company) => found.has(company));
  };
  const tiles = named(/<li[^>]*\bclass="tile\b[^>]*\bdata-brand="([\w-]+)"/g);
  return { brands: named(/\bdata-brand="([\w-]+)"/g), fonts: await fontsOf(tiles.map((company) => ({ company, flow: HOME_PAGE }))) };
}
