import { CONTACT, HOME, RESUME, addressOf } from "./pages.ts";
import { COMPANIES, deck, labels } from "./words.ts";

export const LABS = "/labs/";

export const MENU = [
  { href: HOME, name: labels.work, holds: COMPANIES.map(addressOf) },
  { href: LABS, name: deck.links.labs, holds: ["/labs/"] },
  { href: RESUME, name: deck.links.resume, holds: [] },
  { href: CONTACT, name: labels.write, holds: [] },
];

export const currentOf = ({ href, holds }: (typeof MENU)[number], pathname: string) =>
  href === pathname ? "page" : holds.some((start) => pathname.startsWith(start)) ? "true" : undefined;
