import tokens from "../styles/thejase/tokens.css?raw";
import { BRANDS } from "../site/brands.ts";
import { COMPANIES } from "../site/words.ts";
import { contrast } from "./contrast.ts";

const tokenOf = (name: string) => {
  const value = tokens.match(new RegExp(`--thejase-color-${name}:\\s*(#[\\da-f]{3,8});`))?.[1];
  if (!value) throw new Error(`--thejase-color-${name} is no plain color in tokens.css`);
  return value;
};

export const PAIRS = COMPANIES.map((company) => {
  const { color, onColor } = BRANDS[company];
  const best = Math.max(contrast(color, "#000000"), contrast(color, "#ffffff"));
  return { company, color, ink: onColor, contrast: Math.min(contrast(color, onColor), best) };
});

const page = tokenOf("background");
export const PAGE_COLORS = ["background", "text", "text-muted", "border-strong"].map((name) => {
  const color = tokenOf(name);
  return { name, color, contrast: name === "background" ? undefined : contrast(color, page) };
});
