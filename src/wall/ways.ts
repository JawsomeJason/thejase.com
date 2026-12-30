import type { TileName } from "./places.ts";

type Way = (biteWidth: string, biteHeight: string) => Record<string, string>;

export interface Ways {
  /** Where the logo stands on a closed tile. */
  closed: Way;
  /** Where logo and picture stand on an open one. */
  open: Way;
  /** Where the tile is wide enough for the logo beside the cut, and from how many px on it is. */
  withRoom?: Way;
  roomFrom?: number;
  /** The picture stands over the bite, from whichever side it comes. */
  over?: Way;
}


const ACROSS = { "--thejase-tile-lx": "var(--thejase-tile-aside)", "--thejase-tile-ly": "var(--thejase-tile-l)", "--thejase-tile-lw": "var(--thejase-tile-aside)" };
/** The picture of Food Network comes from the left. Where there is room, the logo stands between it and the bite. */
const BEFORE_BITE: Way = (w) => ({
  "--thejase-tile-between": "126px",
  "--thejase-tile-pr": `calc(${w} + var(--thejase-tile-between) + 34px - var(--thejase-tile-inset))`,
  "--thejase-tile-x": `calc(100cqw - ${w} - 20px - var(--thejase-tile-between)/2)`,
  "--thejase-tile-y": "50cqh",
  "--thejase-tile-own-logo": "none",
  "--thejase-tile-logo-small": "min(var(--thejase-tile-between),100cqh - 56px)",
  "--thejase-tile-reach": "calc(100cqw - var(--thejase-tile-inset) - var(--thejase-tile-pr))",
});
const UNDER: Way = (_, h) => ({ "--thejase-tile-pl": "0px", "--thejase-tile-pb": h, "--thejase-tile-y": `calc(100cqh - (${h} + var(--thejase-tile-inset))/2)` });
const tallest = (h: string) => `(${h} + var(--thejase-tile-inset) - 40px)*var(--thejase-aspect-logo)`;
const OVER: Way = (w, h) => ({
  ...UNDER(w, h),
  "--thejase-tile-x": `calc(${w} + (100cqw - ${w})/2)`,
  "--thejase-tile-own-logo": "none",
  "--thejase-tile-logo-small": `min(100cqw - ${w} - 84px,0.86*${tallest(h)})`,
});
export const WAYS: Partial<Record<TileName, Ways>> = {
  kickstarter: {
    closed: (w) => ({
      "--thejase-tile-logo-x": `calc(${w} + (100cqw - ${w})/2)`,
      "--thejase-tile-logo-wide": `min(100cqw - ${w} - 84px,(100cqh - 100px)*var(--thejase-aspect-logo),var(--thejase-tile-most))`,
    }),
    open: (w, h) => ({
      "--thejase-tile-sides": "right top",
    }),
    over: OVER,
  },
  "food-network": {
    closed: (w) => ({
      "--thejase-tile-logo-x": `calc((100cqw - ${w})/2)`,
      "--thejase-tile-logo-y": "50cqh",
    }),
    /* In a small tile the logo goes over the bite. */
    open: (w, h) => ({
      "--thejase-tile-sides": "left",
          "--thejase-tile-sx": "-1",
      "--thejase-tile-sy": "0",
      "--thejase-tile-pl": "0px",
      "--thejase-tile-pr": w,
      "--thejase-tile-x": `calc(100cqw - (${w} + var(--thejase-tile-inset))/2)`,
      "--thejase-tile-y": `calc((100cqh - ${h})/2)`,
      "--thejase-tile-own-logo": "none",
      "--thejase-tile-logo-small": `min(${w} - 2*var(--thejase-tile-inset) - 4px,100cqh - ${h} - 2*var(--thejase-tile-inset) - 4px)`,
      "--thejase-tile-reach": `calc(100cqw - var(--thejase-tile-inset) - ${w})`,
      "--thejase-tile-room": "calc(var(--thejase-tile-logo-x) - var(--thejase-tile-logo-wide)/2)",
      "--thejase-tile-way": "calc(var(--thejase-tile-x) - var(--thejase-tile-logo-x) + (var(--thejase-tile-logo-wide) - var(--thejase-tile-logo-small))/2)",
    }),
    withRoom: BEFORE_BITE,
    roomFrom: 440,
  },
  pagerduty: {
    closed: (_, h) => ({
      "--thejase-tile-logo-y": `calc((100cqh - ${h})/2)`,
      "--thejase-tile-logo-wide": `min(100cqw - 84px,(100cqh - ${h} - 90px)*var(--thejase-aspect-logo),var(--thejase-tile-most))`,
    }),
    open: (w, h) => ({
      "--thejase-tile-sides": "top",
      ...ACROSS,
      ...UNDER(w, h),
          "--thejase-tile-pt": "0px",
      "--thejase-tile-sx": "0",
      "--thejase-tile-sy": "-1",
      "--thejase-tile-free": `calc(100cqh - ${h} - var(--thejase-tile-logo-y) - var(--thejase-tile-logo-high)/2)`,
      "--thejase-tile-far": "calc(var(--thejase-tile-y) + var(--thejase-tile-h1)/2 - var(--thejase-tile-logo-y) - var(--thejase-tile-logo-high)/2)",
      "--thejase-tile-x": `calc((100cqw - ${w})/2)`,
      "--thejase-tile-own-logo": "none",
      "--thejase-tile-logo-small": `min(100cqw - ${w} - 84px,0.86*${tallest(h)})`,
    }),
  },
};
