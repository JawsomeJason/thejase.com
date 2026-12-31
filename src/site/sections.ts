import { HOME_PAGE, hasExhibit } from "./exhibits.ts";
import { LAYOUT } from "./layout.ts";
import { isNetwork, sentences, wordsOf, type Company, type Project } from "./words.ts";

export interface Window {
  flow: string;
  caption: string;
}

export interface Section {
  id?: string;
  title: string;
  lead?: string;
  facts: string[];
  window?: Window;
  link?: Project["link"];
  /** Work with no window: told in words, on the company's color. */
  told?: Project[];
}

const LARGE = 240;
const BRIEF = 60;
const MOST_FACTS = 3;

/** The project of a network that tells of its home page. It stands beside that page, or nowhere. */
const HOME_PAGE_PROJECT = "front";

const longWords = (text: string) => new Set(text.toLowerCase().match(/[a-z0-9%]{4,}/g) ?? []);
/** A fact that says again what stands before it: most of its long words are there already. */
const repeats = (fact: string, said: string[]) => {
  const [mine, before] = [longWords(fact), longWords(said.join(" "))];
  return mine.size > 0 && [...mine].filter((word) => before.has(word)).length / mine.size > 0.6;
};

const factsBeside = (company: Company, project: string) => {
  const { facts = [], changed } = wordsOf(company);
  return (LAYOUT[company].beside?.[project] ?? []).flatMap((begins) => (begins === "changed" ? changed || [] : (facts.find((fact) => fact.startsWith(begins)) ?? [])));
};

const windowOf = (company: Company, { id, caption }: Project): Window => ({
  flow: id,
  caption: LAYOUT[company].captions?.[id] ?? caption,
});

const homePageOf = (company: Company): Window => ({ flow: HOME_PAGE, caption: `${wordsOf(company).name}'s home page.` });

export function sectionsOf(company: Company): Section[] {
  const { projects: all, job } = wordsOf(company);
  const { opens, jobSentence = 0, tellsOf = {} } = LAYOUT[company];
  const projects = all.filter(({ id, title, text }) => title && text && !Object.values(tellsOf).includes(id));
  const find = (id: string) => projects.find((project) => project.id === id)!;

  const exhibit = opens && "exhibit" in opens && hasExhibit(company, opens.exhibit) ? opens : undefined;
  const front = exhibit ? find(exhibit.exhibit) : opens && "project" in opens ? find(opens.project) : undefined;
  const rest = projects.filter((project) => project !== front && !(isNetwork(company) && project.id === HOME_PAGE_PROJECT));
  const isBrief = rest.length === 1 && rest[0]!.text.length < BRIEF && !hasExhibit(company, rest[0]!.id);
  const under = isBrief ? [] : rest;

  const jobSaid = sentences(job);
  const jobLeads = !front || exhibit?.leads === "job";
  const told = front ? sentences(front.text) : [];
  const lead = jobLeads ? jobSaid[jobSentence]! : told[0]!;
  const beside = front ? factsBeside(company, front.id) : [];
  const facts = !front ? jobSaid.filter((said) => said !== lead) : jobLeads ? [...told, ...beside] : exhibit ? [...told.slice(1), ...beside, jobSaid[0]!] : [...told.slice(1), ...beside];
  const kept: string[] = [];
  for (const fact of [...(isBrief ? [rest[0]!.text] : []), ...facts]) if (!repeats(fact, [lead, ...kept])) kept.push(fact);

  const first: Section = {
    id: exhibit?.exhibit,
    title: "",
    lead,
    facts: kept.slice(0, MOST_FACTS),
    window: exhibit ? windowOf(company, front!) : homePageOf(company),
  };

  const words = under.filter(({ id }) => !hasExhibit(company, id) && !(id in tellsOf));
  let large = words.filter(({ text }) => text.length > LARGE);
  if (words.length === under.length && !large.length && words.length > 2) large = words.slice(0, 1);
  const short = words.filter((project) => !large.includes(project));

  const alone = (project: Project): Section => ({
    id: project.id,
    title: project.title,
    facts: factsBeside(company, project.id).filter((fact) => !repeats(fact, [project.text])),
    told: [project],
  });
  const withWindow = (project: Project): Section => {
    const second = all.find(({ id }) => id === tellsOf[project.id]);
    if (second) return { id: project.id, title: project.title, lead: project.text, facts: sentences(second.text), window: windowOf(company, second), link: second.link };
    const [says, ...more] = sentences(project.text);
    return {
      id: project.id,
      title: project.title,
      lead: says,
      facts: [...more, ...factsBeside(company, project.id).filter((fact) => !repeats(fact, [project.text]))].slice(0, MOST_FACTS),
      window: windowOf(company, project),
      link: project.link,
    };
  };
  const sections = under.filter((project) => !short.includes(project)).map((project) => (large.includes(project) ? alone(project) : withWindow(project)));
  if (short.length === 1) sections.push(alone(short[0]!));
  if (short.length > 1) sections.push({ title: "", facts: short.flatMap((project) => alone(project).facts), told: short });
  return [first, ...sections];
}
