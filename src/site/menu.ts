import { CONTACT, HOME, addressOf } from "./pages.ts";
import { COMPANIES, labels } from "./words.ts";

export const MENU = [
  { href: HOME, name: labels.work, holds: COMPANIES.map(addressOf) },
  { href: CONTACT, name: labels.write, holds: [] },
];

export const currentOf = ({ href, holds }: (typeof MENU)[number], pathname: string) =>
  href === pathname ? "page" : holds.some((start) => pathname.startsWith(start)) ? "true" : undefined;
