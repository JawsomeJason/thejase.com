import layerOrder from "../styles/layers.css?raw";
import tokens from "../styles/thejase/tokens.css?raw";
import { colorOf, cssOf, inksOf, sceneOf } from "./ink.ts";
import { logoOf } from "./logos.ts";
import type { Company } from "./words.ts";

interface Brand {
  color: string;
  /** Text and lines on that color, where the browser cannot work it out by itself. */
  onColor: string;
  font: string;
  /** The most paper that a primary button takes in on this color, where the usual share makes its words too weak. */
  mostPaper?: number;
  /** How much black or white the words of a main button take, away from their ground, from 0 to 1. Only where paper alone does not keep them readable under the light of a button. */
  wordsApart?: number;
  /** The same for the top of the other buttons, away from the words on it. */
  groundApart?: number;
}

/** What a company changes on our pages. Its places on the wall are in wall/places.ts. */
export const BRANDS: Record<Company, Brand> = {
  kickstarter: { color: "#05ce78", onColor: "#000000", font: "Inter Tight" },
  humu: { color: "#fb5607", onColor: "#050530", font: "Barlow", mostPaper: 0.17 },
  unicycle: { color: "#054ada", onColor: "#ffffff", font: "Newsreader", mostPaper: 0.12 },
  brightwheel: { color: "#4a58b0", onColor: "#ffffff", font: "Mulish", mostPaper: 0.08 },
  "clover-health": { color: "#0d6d5e", onColor: "#ffffff", font: "Figtree", mostPaper: 0.07 },
  nerdwallet: { color: "#8dc63f", onColor: "#161616", font: "Montserrat" },
  pagerduty: { color: "#06ac38", onColor: "#0c0c0c", font: "Outfit" },
  "hunters-alley": { color: "#333333", onColor: "#fff", font: "Libre Franklin" },
  "one-kings-lane": { color: "#357747", onColor: "#fff", font: "Kings Serif", wordsApart: 0.04, mostPaper: 0 },
  hgtv: { color: "#1a817f", onColor: "#fff", font: "Fira Sans", wordsApart: 0.1, groundApart: 0.08, mostPaper: 0 },
  "food-network": { color: "#a8011b", onColor: "#fff", font: "Fira Sans", mostPaper: 0.17 },
  "diy-network": { color: "#b60505", onColor: "#fff", font: "Arimo", mostPaper: 0.12 },
  "cooking-channel": { color: "#90d642", onColor: "#14210a", font: "Montserrat" },
  "travel-channel": { color: "#172d93", onColor: "#fff", font: "Barlow Semi Condensed" },
  "great-american-country": { color: "#382716", onColor: "#fff", font: "Country Slab" },
};

const scene = sceneOf(tokens);

const ruleFor = (company: Company) => {
  const { color, onColor, font, mostPaper, wordsApart, groundApart } = BRANDS[company];
  return `[data-brand="${company}"] {
    --thejase-color-brand: ${color};
    --thejase-color-on-brand: ${onColor};
    --thejase-color-logo: #fff;
    --thejase-color-print: ${cssOf(inksOf(colorOf(color), scene))};
    --thejase-font-brand: "${font}", var(--thejase-font-sans);
    --thejase-aspect-logo: ${logoOf(company).ratio};${mostPaper === undefined ? "" : `
    --thejase-paper-most: ${mostPaper};`}${wordsApart === undefined ? "" : `
    --thejase-label-apart: ${wordsApart};`}${groundApart === undefined ? "" : `
    --thejase-ground-apart: ${groundApart};`}
  }`;
};

/** Layer brand. It stands first in the head, so it also says the order of all layers. */
export const brandSheet = (companies: Company[]) => `${layerOrder.trim()}
@layer brand {
  ${companies.map(ruleFor).join("\n  ")}
  @supports (color: contrast-color(red)) {
    [data-brand] {
      --thejase-color-on-brand: contrast-color(var(--thejase-color-brand));
    }
  }
}`;
