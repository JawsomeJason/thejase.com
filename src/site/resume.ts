import source from "../content/resume.md?raw";
import { COMPANIES, NETWORKS, typeset, wordsOf, type Company } from "./words.ts";

const said = (words: string) => typeset(words.trim()).replaceAll(" - ", " – ");
const linesOf = (block: string) => block.split("\n").map((line) => line.trim()).filter(Boolean);

const parts = Object.fromEntries(
  source
    .split(/^## /m)
    .slice(1)
    .map((part) => [part.slice(0, part.indexOf("\n")).trim(), part.slice(part.indexOf("\n"))]),
);
const partOf = (name: string) => {
  const part = parts[name];
  if (!part) throw new Error(`resume.md has no part called ${name}`);
  return part;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Mar 2023" as a machine reads it. "Present" has no date. */
const machineDate = (date: string) => {
  const [month, year] = date.split(" ");
  return year && `${year}-${String(MONTHS.indexOf(month!) + 1).padStart(2, "0")}`;
};

const networkNames = new RegExp(`(${NETWORKS.map((network) => wordsOf(network).name).join("|")})`);
const lineOf = (line: string): { text: string; brands: { page: Company; name: string; after: string }[] } => {
  const [text, ...pieces] = line.split(networkNames);
  const brands = pieces.flatMap((name, at) => {
    const page = NETWORKS.find((network) => wordsOf(network).name === name);
    return page ? [{ page, name, after: pieces[at + 1]! }] : [];
  });
  return { text: text!, brands };
};

/** The six brands of this company have pages, and it has none itself. */
export const PARENT_OF_NETWORKS = "Scripps Networks Interactive";

const [name, title, reach, summary] = linesOf(partOf("Top")).map((line) => line.replaceAll("**", ""));
const links = reach!.split(" · ");
const [school, subject] = linesOf(partOf("Education"));

export const resume = {
  name: name!,
  title: title!,
  links,
  summary: said(summary!),
  jobs: partOf("Experience")
    .split(/^### /m)
    .slice(1)
    .map((block) => {
      const [company, role, dates, ...work] = linesOf(block);
      return {
        company: company!,
        page: COMPANIES.find((known) => wordsOf(known).name === company),
        role: role!,
        dates: dates!.split(" - ").map((date) => ({ date, machine: machineDate(date) })),
        work: work.map((line) => lineOf(said(line.replace(/^- /, "")))),
      };
    }),
  skills: said(partOf("Skills")),
  school: school!,
  subject: said(subject!),
};
