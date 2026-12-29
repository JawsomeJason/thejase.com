import { escape } from "../data/words.js";

export const drawing = '<svg viewBox="0 0 28 33" aria-hidden="true"><path d="M13.6 14.5C13 7.5 8.5 2.5 4.5 4c-4 1.8-2.6 8.7 1 14.5l8.3 12.3c2.4-8.3 11.6-16.7 11.4-24-.2-4.6-5-5.7-8.3-2.3-2.6 2.7-3.6 6.7-3.3 11.5"/></svg>';

export const heart = ({ id, name, loves }, isLoved, kind = "corner") => {
  const count = loves + isLoved;
  return `<button type="button" class="heart ${kind}" data-love="${id}" aria-pressed="${isLoved}" aria-label="Love ${escape(name)}, ${count} hunters love this">${drawing}<span>${kind === "corner" ? count : `${count} hunters love this`}</span></button>`;
};
