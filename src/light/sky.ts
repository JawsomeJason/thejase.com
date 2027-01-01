/** All that crosses between who works out the sky (src/daylight) and what its light does to a page (src/light). */

/** Degrees. `height` is over the horizon as it is seen. `side` is the way from where it stands highest: 0 there, below 0 before, above 0 after. */
export interface Place {
  height: number;
  side: number;
}

/** The sun of a day is never under NIGHT_BELOW, and the sun of a night never over it. */
export interface Sky {
  is: "day" | "night";
  sun: Place;
}

export const NIGHT_BELOW = -1.5;
