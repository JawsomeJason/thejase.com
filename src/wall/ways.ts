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


const ACROSS = { "--_lx": "var(--_aside)", "--_ly": "var(--_l)", "--_lw": "var(--_aside)" };
export const JOB_BESIDE = {
  "--_sides": "right",
  "--_sx": "1",
  "--_sy": "0",
  "--_x0": "50cqw",
  "--_pt": "0px",
  "--_pb": "0px",
  "--_pl": "calc(46cqw - var(--_inset))",
  "--_x": "calc(23cqw + 4px)",
  "--_y": "calc(50cqh - 44px)",
  "--_w1": "min(46cqw - var(--_from-tile) - var(--_from-page),52cqh*var(--thejase-aspect-logo),200px)",
  "--_told": "1",
  "--_ty": "calc(var(--_y) + var(--_h1)/2 + 12px)",
  "--_role-l": "var(--_from-tile)",
  "--_role-w": "calc(46cqw - var(--_from-tile) - var(--_from-page))",
};
/** The picture of Food Network comes from the left. Where there is room, logo and role stand between it and the bite. */
const BEFORE_BITE: Way = (w) => ({
  "--_told": "1",
  "--_words": "130px",
  "--_pr": `calc(${w} + var(--_from-tile) + var(--_words) + var(--_from-page) - var(--_inset))`,
  "--_x": `calc(100cqw - ${w} - var(--_from-tile) - var(--_words)/2)`,
  "--_y": "calc(50cqh - 24px)",
  "--_w1": "min(var(--_words),100cqh - 2*var(--_from-tile) - 50px)",
  "--_ty": "calc(var(--_y) + var(--_h1)/2 + 10px)",
  "--_role-l": `calc(100cqw - ${w} - var(--_from-tile) - var(--_words))`,
  "--_role-w": "var(--_words)",
  "--_reach": "calc(100cqw - var(--_inset) - var(--_pr))",
});
const FROM_TOP: Way = (w, h) => ({
  "--_words": "200px",
  "--_pl": "0px",
  "--_pb": h,
  "--_x": `calc(${w} + var(--_from-tile) + var(--_w1)/2)`,
  "--_y": `calc(100cqh - (${h} + var(--_inset))/2)`,
  "--_w1": `min(100cqw - ${w} - 2*var(--_from-tile) - var(--_words) - 24px,(${h} + var(--_inset) - var(--_from-tile) - var(--_from-page))*var(--thejase-aspect-logo))`,
  "--_ty": "calc(var(--_y) - 1.3*var(--thejase-text-sm))",
  "--_role-l": "calc(var(--_x) + var(--_w1)/2 + 24px)",
  "--_role-w": "var(--_words)",
});

export const WAYS: Partial<Record<TileName, Ways>> = {
  kickstarter: {
    closed: (w) => ({
      "--_x0": `calc(${w} + (100cqw - ${w})/2)`,
      "--_w0": `min(100cqw - ${w} - 84px,(100cqh - 100px)*var(--thejase-aspect-logo),var(--_most))`,
    }),
    open: (w, h) => ({
      "--_pale": "0.945",
      "--_sides": "right top",
      "--_panel": `calc(100cqh - ${h})`,
    }),
    fromTop: FROM_TOP,
  },
  "food-network": {
    closed: (w) => ({
      "--_x0": `calc((100cqw - ${w})/2)`,
      "--_y0": "50cqh",
    }),
    /* In a small tile the logo goes over the bite. */
    open: (w, h) => ({
      "--_sides": "left",
      "--_told": "0",
      "--_sx": "-1",
      "--_sy": "0",
      "--_pl": "0px",
      "--_pr": w,
      "--_x": `calc(100cqw - (${w} + var(--_inset))/2)`,
      "--_y": `calc((100cqh - ${h})/2)`,
      "--_w1": `min(${w} - 2*var(--_inset) - 4px,100cqh - ${h} - 2*var(--_inset) - 4px)`,
      "--_reach": `calc(100cqw - var(--_inset) - ${w})`,
      "--_room": "calc(var(--_x0) - var(--_w0)/2)",
      "--_way": "calc(var(--_x) - var(--_x0) + (var(--_w0) - var(--_w1))/2)",
    }),
    withRoom: BEFORE_BITE,
  },
  pagerduty: {
    closed: (_, h) => ({
      "--_y0": `calc((100cqh - ${h})/2)`,
      "--_w0": `min(100cqw - 84px,(100cqh - ${h} - 90px)*var(--thejase-aspect-logo),var(--_most))`,
    }),
    open: (w, h) => ({
      "--_sides": "top",
      ...ACROSS,
      "--_told": "1",
      "--_pl": "0px",
      "--_pb": h,
      "--_sx": "0",
      "--_sy": "-1",
      "--_free": `calc(100cqh - ${h} - var(--_y0) - var(--_h0)/2)`,
      "--_far": "calc(var(--_y) + var(--_h1)/2 - var(--_y0) - var(--_h0)/2)",
      "--_x": "calc(var(--_from-tile) + var(--_w1)/2)",
      "--_y": `calc(100cqh - (${h} + var(--_inset))/2)`,
      "--_ty": "calc(var(--_y) - 1.3*var(--thejase-text-sm))",
      "--_role-l": "calc(var(--_x) + var(--_w1)/2 + 12px)",
      "--_role-w": "112px",
      "--_w1": `min(100cqw - ${w} - 2*var(--_from-tile) - 124px,(${h} + var(--_inset) - var(--_from-tile) - var(--_from-page))*var(--thejase-aspect-logo))`,
    }),
  },
};
