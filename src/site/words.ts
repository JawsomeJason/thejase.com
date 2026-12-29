import deck from "../content/deck.json";
import labels from "../content/labels.json";

export { deck, labels };

export type Company = keyof typeof deck.companies;

export interface Project {
  id: string;
  title: string;
  text: string;
  caption: string;
}

export interface CompanyWords {
  name: string;
  shortName?: string;
  years: string;
  role: string;
  job: string;
  projects: Project[];
  facts?: string[];
  changed?: string;
  /** The month and year in which its home page looked as it does here. */
  homePageDate: string;
  link?: { company: Company; project: string };
}

export const COMPANIES = deck.brands as Company[];
/** The six brands of Scripps Networks. */
export const NETWORKS = COMPANIES.slice(COMPANIES.indexOf("food-network"));
export const isNetwork = (company: Company) => NETWORKS.includes(company);
export const wordsOf = (company: Company) => deck.companies[company] as CompanyWords;
export const shortNameOf = (company: Company) => wordsOf(company).shortName || wordsOf(company).name;

/** Curly quotes, as the site prints them. */
export const typeset = (words: string) => words.replace(/"([^"]*)"/g, "“$1”").replaceAll("'", "’");
export const sentences = (words: string) => words.split(/(?<=\.)\s+/).filter(Boolean);

const escaped = (words: string) => words.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
/** The same words with the stressed ones marked. */
export const stressed = (words: string) => {
  const stressedWords = labels.strong.reduce((said, part) => said.replace(part, `<em>${part}</em>`), escaped(words));
  return typeset(labels.keepTogether.reduce((said, part) => said.replaceAll(part, part.replace(" ", "&nbsp;")), stressedWords));
};
/** A job title that never breaks at its hyphen. */
export const unbroken = (words: string) => words.replaceAll("-", "‑");
