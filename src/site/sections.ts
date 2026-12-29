import { LAYOUT } from "./layout.ts";
import { sentences, wordsOf, type Company, type Project } from "./words.ts";

export interface Section {
  id?: string;
  title: string;
  lead?: string;
  facts: string[];
  /** Work that is told in words, on the company's color. */
  told?: Project[];
}

const MOST_FACTS = 3;

export function sectionsOf(company: Company): Section[] {
  const { projects: all, job } = wordsOf(company);
  const [first, ...rest] = all.filter(({ title, text }) => title && text);
  const said = sentences(job);
  const lead = said[LAYOUT[company].jobSentence ?? 0]!;
  return [
    { title: "", lead, facts: said.filter((one) => one !== lead).slice(0, MOST_FACTS), told: [first!] },
    { title: "", facts: [], told: rest },
  ];
}
