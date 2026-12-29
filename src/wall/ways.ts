import type { TileName } from "./places.ts";

type Way = (biteWidth: string, biteHeight: string) => Record<string, string>;

export interface Ways {
  /** Where the logo stands on a closed tile. */
  closed: Way;
}

export const WAYS: Partial<Record<TileName, Ways>> = {
  kickstarter: {
    closed: (w) => ({
      "--_x0": `calc(${w} + (100cqw - ${w})/2)`,
      "--_w0": `min(100cqw - ${w} - 84px,(100cqh - 100px)*var(--thejase-aspect-logo),var(--_most))`,
    }),
  },
  "food-network": {
    closed: (w) => ({
      "--_x0": `calc((100cqw - ${w})/2)`,
      "--_y0": "50cqh",
    }),
  },
  pagerduty: {
    closed: (_, h) => ({
      "--_y0": `calc((100cqh - ${h})/2)`,
      "--_w0": `min(100cqw - 84px,(100cqh - ${h} - 90px)*var(--thejase-aspect-logo),var(--_most))`,
    }),
  },
};
