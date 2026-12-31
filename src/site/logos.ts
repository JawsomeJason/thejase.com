import type { Company } from "./words.ts";

const files = import.meta.glob<string>("../assets/logos/*.svg", { query: "?raw", import: "default", eager: true });

const STOPS = [0, 1, 2, 3, 4, 5, 6];

/** A logo is drawn once on a page. Every other place on that page points to the drawing, so the names inside it stay single. */
export const logoOf = (company: Company) => {
  const id = `logo-${company}`;
  const source = files[`../assets/logos/${company}.svg`]!.trim();
  const viewBox = source.match(/viewBox="([^"]+)"/)![1]!;
  const [, , width, height] = viewBox.split(/[\s,]+/).map(Number);
  return {
    /** A gradient over the whole drawing. aspects/logo-ink.css colors its stops while the logo is pulled out, and `fill: url(#foil-…)` turns the drawing to foil. */
    foil: `<linearGradient id="foil-${company}" class="logo-gradient" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${width}" y2="${height! / 2}">${STOPS.map((at) => `<stop offset="${at / (STOPS.length - 1)}" style="--thejase-foiled-at:${at}"/>`).join("")}</linearGradient>`,
    ratio: (width! / height!).toFixed(3),
    drawing: source.replace(/^<svg(?:(?!>)[\s\S])*?>/, (opening) => `<svg id="${id}" class="company-logo"${opening.slice(4).replace(/\s(?:xmlns|id|version)="[^"]*"/g, "")}`),
    copy: `<svg class="company-logo" viewBox="0 0 ${width} ${height}" aria-hidden="true"><use href="#${id}"/></svg>`,
  };
};
