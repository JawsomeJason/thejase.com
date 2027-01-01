import { NIGHT_BELOW, type Sky } from "./sky.ts";

/** Red, green and blue in linear light. */
export type Rgb = [number, number, number];
/** All that a page needs for a sky. `height` and `side` are those of the light that is drawn, in degrees: the sun, and at night a moon that hangs at the top left every night. */
export interface Light {
  height: number;
  side: number;
  /** Half of the disc, in degrees. */
  size: number;
  byMoon: boolean;
  /** How bright an eye that got used to it sees the page. 1 is a sun 30 degrees high. */
  level: number;
  /** The light without a direction and the one with. Both are gray: only the lamp has a color. */
  roomLight: number;
  share: number;
  /** How much brighter the page is on the side where the sun went down, as an exponent. */
  glow: number;
  glowSide: number;
  /** A lamp at the pointer, with the falloff of nature. 0 by day. */
  lamp: number;
  lampColor: Rgb;
  /** How far a printed color follows the light. */
  print: number;
}

const D = Math.PI / 180, { sin, cos, exp, log, max, min, asin } = Math;
const clamp = (v: number, low: number, high: number) => min(high, max(low, v));
const ease = (v: number, from: number, to: number) => { const t = clamp((v - from) / (to - from), 0, 1); return t * t * (3 - 2 * t); };
const between = (a: number, b: number, t: number) => a + (b - a) * t;
export const lum = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const even = (c: Rgb) => c.map((v) => v / lum(c)) as Rgb;
/** From here down the page is as dark as it gets. */
const FULL_NIGHT = -18;
/* The moon of the page is no moon of an almanac. A button that the lamp does not reach needs a light side on every night. */
const MOON = { height: 26, side: -35 };

/* How much light falls on the ground, in lux, from noon to night. U.S. Naval Observatory, Circular 171 (Janiczek and DeYoung, 1987). */
function lux(h: number) {
  const X = 753.66156, u = sin(h * D), s = asin((X * cos(h * D)) / (X + 1)), m = X * (cos(s) - u) + cos(s);
  return 133775 * (exp(-0.21 * m) * u + 0.0289 * exp(-0.042 * m) * (1 + ((h + 90) * u) / 57.29577951)) + 0.0005;
}
/* How the light of the day is parted between sun and sky. ESRA clear-sky model (Rigollier, Bauer, Wald, 2000). `haze` is the turbidity of Linke. */
const air = (h: number) => 1 / (sin(h * D) + 0.50572 * (h + 6.07995) ** -1.6364);
function parts(h: number, haze: number) {
  const m = air(h), s = sin(h * D), thin = 1 / (6.6296 + 1.7513 * m - 0.1202 * m ** 2 + 0.0065 * m ** 3 - 0.00013 * m ** 4), t = -1.5843e-2 + 3.0543e-2 * haze + 3.797e-4 * haze ** 2;
  const a = max(2.6463e-1 - 6.1581e-2 * haze + 3.1408e-3 * haze ** 2, 2e-3 / t), b = 2.0402 + 1.8945e-2 * haze - 1.1161e-2 * haze ** 2, c = -1.3025 + 3.9231e-2 * haze + 8.5079e-3 * haze ** 2;
  return { sun: s * exp(-0.8662 * haze * m * thin), sky: t * (a + b * s + c * s * s) };
}

const HAZE = 7.98, SEEN = 29.74, full = (({ sun, sky }) => sun + sky)(parts(SEEN, HAZE));   // his own setting: a sun of 30 degrees in haze has the level 1
const PLAIN = 23;   // the look of a page that knows no hour
const ADAPTS = 0.055;   // how much of a change in light an eye still sees below that height. My number: evenings get dimmer, and words stay readable
const level = (h: number): number => { if (h >= PLAIN) { const { sun, sky } = parts(h, HAZE); return min((sun + sky) / full, 1.1); } return level(PLAIN) * (lux(h) / lux(PLAIN)) ** ADAPTS; };
/* The eye takes most of a strong tint away. `most` is what stays at the most, as a logarithm of red or blue by green. */
const calmed = (c: Rgb, most = 0.12) => { const [r, , b] = c.map((v) => log(v / c[1])) as Rgb; return even([exp(most * 0.8 * Math.tanh(r / most / 0.8)), 1, exp(most * Math.tanh(b / most))]); };
const gray = (v: number): [number, number, number] => { const s = Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)); return [s, s, s]; };

/* Dusk. The paper stays the same paper, and the light on it falls. Between noon and night the light falls a hundred million times, and an eye that gets used to it sees a small part of that.
   `lasting` is that part, as an exponent. With 0.37 the paper is dark 11 degrees under the horizon, near the end of nautical twilight. My number, and no measurement. */
const lasting = 0.37, falls = (h: number) => ((1 + (lux(0) / lux(h)) ** (3 * lasting)) / (1 + (lux(0) / lux(60)) ** (3 * lasting))) ** (-1 / 3);
export const PAPER = 0.874;   // how much of the light the paper sends back, in linear light
/* No gray carries words at 7 to 1. Black does it down to a paper of 0.30, and white from 0.10. Between them the best that both can do is 4.58. */
const heightFor = (paper: number) => { let [high, low]: [number, number] = [20, -18]; for (let i = 0; i < 40; i++) { const middle = (high + low) / 2; if (falls(middle) * level(NIGHT_BELOW) * PAPER > paper) high = middle; else low = middle; } return high; };
const LEAVES = 0.3, REACHES = 0.1, from = heightFor(LEAVES * 1.12), to = heightFor(REACHES * 0.88), BETWEEN = (from + to) / 2, FAST = 0.95;
type Pace = "true" | "fast";
/** How the light falls: "true", at the pace of the sky, or "fast", which waits before the gray and goes through it in 1.9 degrees of the sun. */
const fallen = (h: number, pace: Pace) => (pace !== "fast" || h > from || h < to ? falls(h) : exp(between(log(falls(from)), log(falls(to)), 1 - ease(h, BETWEEN - FAST, BETWEEN + FAST))));

/** All values that a page needs for a sky. Pure. `pace` is how it goes through dusk. */
export function lightOf(sky: Sky, pace: Pace = "true"): Light {
  const { side } = sky.sun, isNight = sky.is === "night", h = isNight && sky.sun.height > NIGHT_BELOW ? FULL_NIGHT : !isNight && sky.sun.height < NIGHT_BELOW ? 15 : sky.sun.height;
  const morning = 1 - ease(side, -50, 50), low = max(h, 2.5), dusk = 1 - ease(h, NIGHT_BELOW, 5);
  const haze = between(4 - morning, HAZE, ease(h, 6, PLAIN));   // the air of a morning is a little clearer than that of an evening. My number
  const { sun, sky: whole } = parts(low, haze), F = fallen(h, pace);
  /* Once the sun is gone the whole sky lights the page, from everywhere: what has a side sinks to nothing, and it is as wide as a quarter of the sky. */
  const glowShare = between(sun / (sun + whole), 0.2, dusk) * ease(h, -4.5, NIGHT_BELOW);
  /* The moon and the lamp do not get stronger at night. They are there as soon as somebody turns the lamp on, and the sky leaves them alone. Both are weak beside a day, and far too strong beside a real night: without them a button has no edge. */
  const up = 1 - ease(h, -9, -4.5), byMoon = h < -4.5, isLate = 1 - ease(h, -4.5, -1);
  return {
    height: byMoon ? MOON.height : max(h, between(14, 18, dusk)), side: byMoon ? MOON.side : side, byMoon, size: byMoon ? 6 : between(9.5, 34, dusk),
    level: level(max(h, NIGHT_BELOW)),
    roomLight: F * (1 - glowShare) + 0.02 * (1 - F), share: byMoon ? 0.048 * up : F * glowShare,
    glow: 0.18 * (1 - ease(h, -2, 3)) * ease(h, -13, -7), glowSide: side,   // the sky is brighter where the sun went down, so the page is too
    lamp: 0.075 * isLate, lampColor: calmed([1.25, 0.97, 0.6]), print: 0.055,
  };
}
/** How much brighter one place of the page is at dusk. `u` goes from -1 to 1, from the dark side of the sky to the side of the sun. */
const glowAt = (light: Light, u: number) => exp(light.glow * u);
/** The light on flat paper, in linear red, green and blue. `far` is the way to the lamp in px. */
export const flat = (light: Light, far = 1e6, u = 0): Rgb => { const lamp = light.lamp * (220 / Math.hypot(220, far)) ** 3, g = glowAt(light, u); const even = light.roomLight * g + light.share; return light.lampColor.map((part) => even + part * lamp) as Rgb; };
/** The words on paper of a brightness. They are black or white, whichever carries more, and the small ones are as gray as 4.75 to 1 allows. `was` keeps words from changing back and forth, and `shaded` is what a shade leaves of the paper: a tile may throw one on a line of text. */
export function wordsOn(paper: number, was?: boolean, shaded = 1) {
  const isLight = paper < (was === undefined ? 0.1791 : was ? 0.1808 : 0.1775);
  return isLight ? { isLight, ink: gray(between(0.86, 1, ease(paper, 0.04, 0.1))), quiet: gray(min(1, max(0.5, 4.75 * (paper + 0.05) - 0.05))) } : { isLight, ink: gray(between(0, 0.008, ease(paper * shaded, 0.32, 0.42))), quiet: gray(max(0, min(0.0685, (paper * shaded + 0.05) / 4.75 - 0.05))) };
}
