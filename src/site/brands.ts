import layerOrder from "../styles/layers.css?raw";
import { logoOf } from "./logos.ts";
import type { Company } from "./words.ts";

interface Brand {
  color: string;
  /** Text and lines on that color, where the browser cannot work it out by itself. */
  onColor: string;
  font: string;
  /** The most paper that a primary button takes in on this color, where the usual share makes its words too weak. */
  paperShare?: number;
}

/** What a company changes on our pages. Its places on the wall are in wall/places.ts. */
export const BRANDS: Record<Company, Brand> = {
  kickstarter: { color: "#05ce78", onColor: "#000000", font: "Inter Tight" },
  humu: { color: "#fb5607", onColor: "#050530", font: "Barlow", paperShare: 0.24 },
  unicycle: { color: "#054ada", onColor: "#ffffff", font: "Newsreader" },
  brightwheel: { color: "#4a58b0", onColor: "#ffffff", font: "Mulish", paperShare: 0.22 },
  "clover-health": { color: "#0d6d5e", onColor: "#ffffff", font: "Figtree", paperShare: 0.21 },
  nerdwallet: { color: "#8dc63f", onColor: "#161616", font: "Montserrat" },
  pagerduty: { color: "#06ac38", onColor: "#0c0c0c", font: "Outfit" },
  "hunters-alley": { color: "#333333", onColor: "#fff", font: "Libre Franklin" },
  "one-kings-lane": { color: "#357747", onColor: "#fff", font: "Kings Serif", paperShare: 0.13 },
  hgtv: { color: "#1a817f", onColor: "#fff", font: "Fira Sans", paperShare: 0.03 },
  "food-network": { color: "#a8011b", onColor: "#fff", font: "Fira Sans" },
  "diy-network": { color: "#b60505", onColor: "#fff", font: "Arimo" },
  "cooking-channel": { color: "#90d642", onColor: "#14210a", font: "Montserrat" },
  "travel-channel": { color: "#172d93", onColor: "#fff", font: "Barlow Semi Condensed" },
  "great-american-country": { color: "#382716", onColor: "#fff", font: "Country Slab" },
};

const ruleFor = (company: Company) => {
  const { color, onColor, font, paperShare } = BRANDS[company];
  return `[data-brand="${company}"] {
    --thejase-color-brand: ${color};
    --thejase-color-on-brand: ${onColor};
    --thejase-color-logo: #fff;
    --thejase-font-brand: "${font}", var(--thejase-font-sans);
    --thejase-aspect-logo: ${logoOf(company).ratio};${paperShare === undefined ? "" : `
    --thejase-paper-share: ${paperShare};`}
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
