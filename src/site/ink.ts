import { flat, lightOf, lum, type Rgb } from "../light/light-of.ts";

/** A color in linear light, from 0 to 1. */
export type Color = Rgb;

/** The cloth and the lights that fall on it. */
export interface Scene {
  /** What the bare cloth sends back in white light. */
  cloth: Color;
  /** By day a light from the top left lies on the paper. What it leaves of the cloth at the darkest place of the window, and what it leaves of a logo in the middle. It goes out while the sun sets, so at the turn the cloth is the same everywhere. */
  darkest: Color;
  warm: Color;
}
/** The ink of one company at every hour. By day it is a color that the light of the hour falls on. At dusk and at night it is a straight line of that light: `of` times the light, and `more`. */
export interface Inks {
  day: Color;
  dusk: { of: Color; more: Color };
  night: { of: Color; more: Color };
}

/** Under this light the page turns: light words on a dark cloth. The light says when (src/light), and writes color-scheme at that moment. */
export const TURNS_AT = 0.224;
const LETS_THROUGH = 0.18;   // how much of the cloth the mask of aspects/printed-ink.css shows, on average
const BY_DAY = 3.5, FROM_DUSK = 3.12;   // to 1. The ink is thin on the lightest threads, so a print of thin lines shows a little less. From dusk on each tenth more costs color: at the turn a logo is nearly black or white already
const KEEPS = 0.78;   // how much of the strength of its color a company keeps at night

const DAY_ENDS = 5, DEEP_NIGHT = -18;
const lightAt = (height: number, far?: number) => { const light = lightOf({ is: height < -1.5 ? "night" : "day", sun: { height, side: 100 } }); return lum(flat(light, far)) * light.level; };
const LAST_OF_DAY = lightAt(DAY_ENDS), OF_NIGHT = lightAt(DEEP_NIGHT), lampAt = (height: number) => lightAt(height, 0) - lightAt(height), LAMP_AT_THE_TURN = lampAt(-3.05), LAMP_AT_NIGHT = lampAt(DEEP_NIGHT);   // it hangs at the pointer, so any logo can be under it

const each = (color: Color, change: (part: number, at: number) => number) => color.map(change) as Color;
const toLinear = (part: number) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
export const onScreen = (color: Color) => each(color, (part) => (part <= 0.0031308 ? 12.92 * Math.max(part, 0) : 1.055 * Math.min(part, 1) ** (1 / 2.4) - 0.055));
export const colorOf = (hex: string): Color => {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`"${hex}" is no color like #f1f0ef`);
  return [1, 3, 5].map((at) => toLinear(parseInt(hex.slice(at, at + 2), 16) / 255)) as Color;
};
export const hexOf = (color: Color) => `#${onScreen(color).map((part) => Math.round(255 * part).toString(16).padStart(2, "0")).join("")}`;
export const contrast = (one: Color, other: Color) => {
  const [low, high] = [lum(one), lum(other)].sort((a, b) => a - b) as [number, number];
  return (high + 0.05) / (low + 0.05);
};
/** What an eye sees of an ink from afar: the ink, and the cloth that shows through it. The browser mixes them on the numbers of the screen. */
export const printed = (ink: Color, cloth: Color) => { const [one, other] = [onScreen(ink), onScreen(cloth)]; return each(one, (part, at) => toLinear(part * (1 - LETS_THROUGH) + other[at]! * LETS_THROUGH)); };

/** OKLab: how light, and the two parts of the color. */
export const toLab = ([r, g, b]: Color): Color => {
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt) as Color;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
/** The same hue at another lightness. It gives color away where the screen has no such color. */
function atLightness(company: Color, light: number, keeps = 1): Color {
  const [, a, z] = toLab(company);
  for (let much = keeps; ; much -= 0.02) {
    const [l, m, s] = [light + much * (0.3963377774 * a + 0.2158037573 * z), light - much * (0.1055613458 * a + 0.0638541728 * z), light - much * (0.0894841775 * a + 1.291485548 * z)].map((part) => part ** 3) as Color;
    const color: Color = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (much <= 0 || color.every((part) => part > -0.0005 && part < 1.0005)) return each(color, (part) => Math.min(1, Math.max(0, part)));
  }
}
const STEP = 0.005;
/** The first lightness from `from` on that has the contrast, or the last one that there is. */
function first(from: number, step: number, inkAt: (light: number) => Color, cloth: Color, least: number): Color {
  let light = from;
  while (light > 0 && light < 1 && contrast(printed(inkAt(light), cloth), cloth) < least) light = Math.min(1, Math.max(0, light + step));
  return inkAt(light);
}
const inLight = (color: Color, light: number) => each(color, (part) => part * light);
const lineThrough = (low: number, atLow: Color, high: number, atHigh: Color) => { const of = each(atLow, (part, at) => (atHigh[at]! - part) / (high - low)); return { of, more: each(atLow, (part, at) => part - of[at]! * low) }; };

/** The inks of a company on a cloth. Pure: no page and no clock. Only the build calls it. In linear light a contrast is a straight line of the light, so an ink that holds at both ends of a stretch of light holds at each moment between them. */
export function inksOf(company: Color, { cloth, darkest, warm }: Scene): Inks {
  const own = toLab(company)[0];
  const day = each(first(own, -STEP, (light) => inLight(each(atLightness(company, light), (part, at) => part * warm[at]!), LAST_OF_DAY), inLight(darkest, LAST_OF_DAY), BY_DAY), (part) => part / LAST_OF_DAY);
  const darkAtTurn = first(toLab(inLight(day, TURNS_AT))[0], -STEP, (light) => atLightness(company, light), inLight(cloth, TURNS_AT), FROM_DUSK);
  const lightOn = (light: number, least: number) => { const under = inLight(cloth, light); return first(toLab(under)[0], STEP, (one) => atLightness(company, one, KEEPS), under, least); };
  return { day, dusk: lineThrough(TURNS_AT, darkAtTurn, LAST_OF_DAY, inLight(day, LAST_OF_DAY)), night: lineThrough(OF_NIGHT, lightOn(OF_NIGHT + LAMP_AT_NIGHT, FROM_DUSK), TURNS_AT, lightOn(TURNS_AT + LAMP_AT_THE_TURN, FROM_DUSK)) };
}
/** The ink in a light, as the page paints it. */
export const inkIn = ({ day, dusk, night }: Inks, light: Color, isNight: boolean): Color =>
  each(light, (part, at) => (isNight ? part * night.of[at]! + night.more[at]! : Math.max(0, Math.min(part * day[at]!, part * dusk.of[at]! + dusk.more[at]!))));

const number = (part: number) => Number(part.toFixed(4));
/** The inks as one color of CSS. The page knows by its color-scheme if it is night, and by --thejase-light-color how bright it is. */
export function cssOf({ day, dusk, night }: Inks): string {
  const color = (part: (name: string, at: number) => string) => `color(from var(--thejase-light-color) srgb-linear ${["r", "g", "b"].map(part).join(" ")})`;
  return `light-dark(${color((name, at) => `min(${name}*${number(day[at]!)},${name}*${number(dusk.of[at]!)} + ${number(dusk.more[at]!)})`)},${color((name, at) => `calc(${name}*${number(night.of[at]!)} + ${number(night.more[at]!)})`)})`;
}

/** Reads the cloth and the light from the top left from the text of tokens.css, the one place that has them. */
export function sceneOf(tokens: string): Scene {
  const token = (name: string) => tokens.match(new RegExp(`--thejase-${name}:\\s*([^;]+);`))?.[1] ?? "";
  const stops = token("paper-light-warm").match(/#[0-9a-f]{6}/gi)?.map(colorOf), cloth = colorOf(token("color-background"));
  if (!stops || stops.length !== 4) throw new Error("--thejase-paper-light-warm has no four colors, so nobody knows what light falls on the logos");
  const under = (stop: Color) => each(cloth, (part, at) => part * stop[at]!);
  return { cloth, darkest: under(stops[3]!), warm: each(stops[1]!, (part, at) => (part + stops[2]![at]!) / 2) };
}
