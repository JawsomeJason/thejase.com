import { flat, lightOf, lum, PAPER, wordsOn, type Light, type Rgb } from "./light-of.ts";
import type { Sky } from "./sky.ts";

/* The site has no dark sheet yet. So the page keeps the last light of the day that carries its words, until the night can be drawn. */
const LAST_DAY = 5;
/** The light that the site can draw for a sky. */
export const drawnLight = (sky: Sky): Light => lightOf({ is: "day", sun: { height: Math.max(sky.is === "day" ? sky.sun.height : 0, LAST_DAY), side: sky.sun.side } });

const onScreen = (part: number) => Math.round(255 * Math.min(1, part <= 0.0031308 ? 12.92 * part : 1.055 * part ** (1 / 2.4) - 0.055));
const css = (parts: readonly number[]) => `rgb(${parts.join(" ")})`;
/* The darkest paper of the window, at the lower right, and what a shade leaves of it: small gray words stand there too. */
const CORNER = 0.79, SHADED = 0.83;

/** What the light makes of white paper, and the ink of the words on it, as properties of the contract. Pure, so the head can have them ready. */
export function propertiesOf(light: Light): Record<string, string> {
  const paper = flat(light).map((part) => part * light.level) as Rgb, { ink, quiet } = wordsOn(lum(paper) * PAPER * CORNER, undefined, SHADED);
  return {
    "--thejase-light-color": css(paper.map(onScreen)),
    "--thejase-light-lowest": `${light.height.toFixed(1)}deg`,
    "--thejase-light-size": `${light.size.toFixed(1)}deg`,
    "--thejase-light-share": (light.share / (light.share + light.roomLight)).toFixed(3),
    "--thejase-color-text": css(ink),
    "--thejase-color-text-muted": css(quiet),
  };
}

/** Puts a light on the page. The drawing reads it when "look" comes. */
export function wear(light: Light, page: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(propertiesOf(light))) page.style.setProperty(name, value);
  dispatchEvent(new Event("look"));
}
