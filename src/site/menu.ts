import { CONTACT, HOME } from "./pages.ts";
import { labels } from "./words.ts";

export const MENU = [
  { href: HOME, name: labels.work },
  { href: CONTACT, name: labels.write },
];

export const currentOf = ({ href }: (typeof MENU)[number], pathname: string) => (href === pathname ? "page" : undefined);
