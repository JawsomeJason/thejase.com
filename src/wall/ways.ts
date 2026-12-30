import type { TileName } from "./places.ts";

type Way = (biteWidth: string, biteHeight: string) => Record<string, string>;

export interface Ways {
  /** Where the logo stands on a closed tile. */
  closed: Way;
  /** Where logo, job and picture stand on an open one. */
  open: Way;
  /** Where the tile is at least 440px wide. */
  withRoom?: Way;
  /** When the picture comes from the top. */
  fromTop?: Way;
}


const ACROSS = { "--thejase-tile-lx": "var(--thejase-tile-aside)", "--thejase-tile-ly": "var(--thejase-tile-l)", "--thejase-tile-lw": "var(--thejase-tile-aside)" };
export const JOB_BESIDE = {
  "--thejase-tile-sides": "right",
  "--thejase-tile-sx": "1",
  "--thejase-tile-sy": "0",
  "--thejase-tiled-logo-x": "50cqw",
  "--thejase-tile-pt": "0px",
  "--thejase-tile-pb": "0px",
  "--thejase-tile-pl": "calc(46cqw - var(--thejase-tile-inset))",
  "--_x": "calc(23cqw + 4px)",
  "--_y": "calc(50cqh - 44px)",
  "--_w1": "min(46cqw - var(--thejase-tile-from-tile) - var(--thejase-tile-from-page),52cqh*var(--thejase-aspect-logo),200px)",
  "--thejase-tile-told": "1",
  "--thejase-tile-ty": "calc(var(--_y) + var(--thejase-tile-h1)/2 + 12px)",
  "--thejase-tile-role-l": "var(--thejase-tile-from-tile)",
  "--thejase-tile-role-w": "calc(46cqw - var(--thejase-tile-from-tile) - var(--thejase-tile-from-page))",
};
/** The picture of Food Network comes from the left. Where there is room, logo and role stand between it and the bite. */
const BEFORE_BITE: Way = (w) => ({
  "--thejase-tile-told": "1",
  "--_words": "130px",
  "--_pr": `calc(${w} + var(--thejase-tile-from-tile) + var(--_words) + var(--thejase-tile-from-page) - var(--thejase-tile-inset))`,
  "--_x": `calc(100cqw - ${w} - var(--thejase-tile-from-tile) - var(--_words)/2)`,
  "--_y": "calc(50cqh - 24px)",
  "--_w1": "min(var(--_words),100cqh - 2*var(--thejase-tile-from-tile) - 50px)",
  "--thejase-tile-ty": "calc(var(--_y) + var(--thejase-tile-h1)/2 + 10px)",
  "--thejase-tile-role-l": `calc(100cqw - ${w} - var(--thejase-tile-from-tile) - var(--_words))`,
  "--thejase-tile-role-w": "var(--_words)",
  "--thejase-tile-reach": "calc(100cqw - var(--thejase-tile-inset) - var(--_pr))",
});
const FROM_TOP: Way = (w, h) => ({
  "--_words": "200px",
  "--thejase-tile-pl": "0px",
  "--thejase-tile-pb": h,
  "--_x": `calc(${w} + var(--thejase-tile-from-tile) + var(--_w1)/2)`,
  "--_y": `calc(100cqh - (${h} + var(--thejase-tile-inset))/2)`,
  "--_w1": `min(100cqw - ${w} - 2*var(--thejase-tile-from-tile) - var(--_words) - 24px,(${h} + var(--thejase-tile-inset) - var(--thejase-tile-from-tile) - var(--thejase-tile-from-page))*var(--thejase-aspect-logo))`,
  "--thejase-tile-ty": "calc(var(--_y) - 1.3*var(--thejase-text-sm))",
  "--thejase-tile-role-l": "calc(var(--_x) + var(--_w1)/2 + 24px)",
  "--thejase-tile-role-w": "var(--_words)",
});

export const WAYS: Partial<Record<TileName, Ways>> = {
  kickstarter: {
    closed: (w) => ({
      "--thejase-tiled-logo-x": `calc(${w} + (100cqw - ${w})/2)`,
      "--thejase-tiled-logo-wide": `min(100cqw - ${w} - 84px,(100cqh - 100px)*var(--thejase-aspect-logo),var(--thejase-tile-most))`,
    }),
    open: (w, h) => ({
      "--thejase-tile-pale": "0.945",
      "--thejase-tile-sides": "right top",
      "--thejase-tile-panel": `calc(100cqh - ${h})`,
    }),
    fromTop: FROM_TOP,
  },
  "food-network": {
    closed: (w) => ({
      "--thejase-tiled-logo-x": `calc((100cqw - ${w})/2)`,
      "--thejase-tiled-logo-y": "50cqh",
    }),
    /* In a small tile the logo goes over the bite. */
    open: (w, h) => ({
      "--thejase-tile-sides": "left",
      "--thejase-tile-told": "0",
      "--thejase-tile-sx": "-1",
      "--thejase-tile-sy": "0",
      "--thejase-tile-pl": "0px",
      "--_pr": w,
      "--_x": `calc(100cqw - (${w} + var(--thejase-tile-inset))/2)`,
      "--_y": `calc((100cqh - ${h})/2)`,
      "--_w1": `min(${w} - 2*var(--thejase-tile-inset) - 4px,100cqh - ${h} - 2*var(--thejase-tile-inset) - 4px)`,
      "--thejase-tile-reach": `calc(100cqw - var(--thejase-tile-inset) - ${w})`,
      "--thejase-tile-room": "calc(var(--thejase-tiled-logo-x) - var(--thejase-tiled-logo-wide)/2)",
      "--thejase-tile-way": "calc(var(--_x) - var(--thejase-tiled-logo-x) + (var(--thejase-tiled-logo-wide) - var(--_w1))/2)",
    }),
    withRoom: BEFORE_BITE,
  },
  pagerduty: {
    closed: (_, h) => ({
      "--thejase-tiled-logo-y": `calc((100cqh - ${h})/2)`,
      "--thejase-tiled-logo-wide": `min(100cqw - 84px,(100cqh - ${h} - 90px)*var(--thejase-aspect-logo),var(--thejase-tile-most))`,
    }),
    open: (w, h) => ({
      "--thejase-tile-sides": "top",
      ...ACROSS,
      "--thejase-tile-told": "1",
      "--thejase-tile-pl": "0px",
      "--thejase-tile-pb": h,
      "--thejase-tile-sx": "0",
      "--thejase-tile-sy": "-1",
      "--thejase-tile-free": `calc(100cqh - ${h} - var(--thejase-tiled-logo-y) - var(--thejase-tiled-logo-high)/2)`,
      "--thejase-tile-far": "calc(var(--_y) + var(--thejase-tile-h1)/2 - var(--thejase-tiled-logo-y) - var(--thejase-tiled-logo-high)/2)",
      "--_x": "calc(var(--thejase-tile-from-tile) + var(--_w1)/2)",
      "--_y": `calc(100cqh - (${h} + var(--thejase-tile-inset))/2)`,
      "--thejase-tile-ty": "calc(var(--_y) - 1.3*var(--thejase-text-sm))",
      "--thejase-tile-role-l": "calc(var(--_x) + var(--_w1)/2 + 12px)",
      "--thejase-tile-role-w": "112px",
      "--_w1": `min(100cqw - ${w} - 2*var(--thejase-tile-from-tile) - 124px,(${h} + var(--thejase-tile-inset) - var(--thejase-tile-from-tile) - var(--thejase-tile-from-page))*var(--thejase-aspect-logo))`,
    }),
  },
};
