import type { Company } from "../site/words.ts";

/** Where each tile stands: its first row and column, and how many columns and rows it takes. The headline has rows 4 to 7, columns 1 to 8. */
export interface Place {
  row: number;
  column: number;
  wide: number;
  high: number;
  /** A tile whose logo may get wider than the others. */
  hasWideLogo?: boolean;
  /** The width of the logo on a closed tile, where the common one does not suit it. */
  logoWidth?: string;
  /** Room for the logo and the job beside the picture, on a tile that is nearly square. */
  hasJobBeside?: boolean;
  /** Logo and words need the plain ground round them when the hologram shines. */
  keepsGround?: boolean;
  /** The button or badge of the picture that comes nearest when the tile is pulled out. */
  nearest?: string;
  /** The job stands under the logo, on a ground of its own. */
  hasJobUnderLogo?: boolean;
}

const at = (row: number, column: number, wide: number, high: number, more?: Pick<Place, "hasWideLogo" | "logoWidth" | "hasJobBeside" | "keepsGround" | "nearest" | "hasJobUnderLogo">): Place => ({ row, column, wide, high, ...more });

/** In the order in which somebody reads them, which is also the order of the Tab key. */
export const PLACES = {
  humu: at(1, 1, 2, 2),
  unicycle: at(1, 3, 3, 2),
  kickstarter: at(1, 6, 7, 3, { nearest: ".btn.black" }),
  nerdwallet: at(3, 1, 6, 1, { nearest: ".green" }),
  brightwheel: at(4, 9, 4, 2, { nearest: ".go .btn", hasWideLogo: true, keepsGround: true }),
  "clover-health": at(6, 9, 4, 2, { nearest: ".call", hasWideLogo: true, keepsGround: true }),
  pagerduty: at(8, 1, 5, 4, { nearest: ".go .btn" }),
  "one-kings-lane": at(8, 6, 4, 2, { nearest: ".buy", keepsGround: true }),
  "hunters-alley": at(8, 10, 3, 3, { hasJobBeside: true, keepsGround: true }),
  "food-network": at(10, 6, 4, 2, { logoWidth: "72cqh" }),
  "travel-channel": at(11, 4, 2, 3, { logoWidth: "min(72cqw,64cqh*var(--thejase-aspect-logo))" }),
  hgtv: at(11, 9, 4, 2, { nearest: ".search", keepsGround: true, hasJobUnderLogo: true }),
  "diy-network": at(12, 1, 3, 3, { logoWidth: "min(57cqw,62cqh*var(--thejase-aspect-logo))", hasJobBeside: true }),
  "great-american-country": at(12, 6, 3, 2, { logoWidth: "min(60cqw,62cqh*var(--thejase-aspect-logo))", hasJobBeside: true }),
  "cooking-channel": at(13, 9, 4, 1),
  yours: at(14, 1, 12, 2),
} satisfies Record<Company | "yours", Place>;

export type TileName = keyof typeof PLACES;
export const TILE_NAMES = Object.keys(PLACES) as TileName[];
export const placeOf = (name: TileName): Place => PLACES[name];

/** The rows under the headline on a phone: how high each is, in px, and which tiles share it. A tile in two rows takes both. */
export const PHONE_ROWS: [high: number, tiles: TileName[]][] = [
  [296, ["kickstarter"]],
  [92, ["humu", "unicycle"]],
  [194, ["brightwheel"]],
  [194, ["clover-health"]],
  [92, ["nerdwallet"]],
  [260, ["pagerduty"]],
  [150, ["one-kings-lane", "hunters-alley"]],
  [150, ["food-network"]],
  [103, ["hgtv", "travel-channel"]],
  [103, ["hgtv", "diy-network"]],
  [84, ["cooking-channel"]],
  [110, ["great-american-country"]],
  [194, ["yours"]],
];

export type Corner = "tl" | "tr" | "br" | "bl";
/** What a smaller neighbor takes out of a corner, in columns and rows. */
export type Bites = Partial<Record<Corner, { columns: number; rows: number }>>;

const span = (start: number, length: number) => Array.from({ length }, (_, i) => start + i);

const overlaps = (a: Place, b: Place) => a.row < b.row + b.high && b.row < a.row + a.high && a.column < b.column + b.wide && b.column < a.column + a.wide;
export function standsOn(name: string, other: string, places: Record<string, Place> = PLACES): boolean {
  const [mine, its] = [places[name]!, places[other]!];
  if (name === other || !overlaps(mine, its)) return false;
  const larger = its.wide * its.high - mine.wide * mine.high;
  const order = Object.keys(places);
  return larger ? larger > 0 : order.indexOf(name) > order.indexOf(other);
}

export function bitesOf(name: TileName, places: Record<string, Place> = PLACES): Bites {
  const mine = places[name]!;
  const bites: Bites = {};
  for (const [other, its] of Object.entries(places)) {
    if (!standsOn(other, name, places)) continue;
    const columns = span(mine.column, mine.wide).filter((c) => c >= its.column && c < its.column + its.wide);
    const rows = span(mine.row, mine.high).filter((r) => r >= its.row && r < its.row + its.high);
    const corner = `${rows[0] === mine.row ? "t" : "b"}${columns[0] === mine.column ? "l" : "r"}` as Corner;
    bites[corner] = { columns: columns.length, rows: rows.length };
  }
  return bites;
}

const CORNER_NAMES: Record<Corner, string> = { tl: "top-left", tr: "top-right", br: "bottom-right", bl: "bottom-left" };
/** The classes that tell the material `tiled` which corner of a tile is cut out. */
export const cutOf = (name: TileName) => (Object.keys(bitesOf(name)) as Corner[]).slice(0, 1).flatMap((corner) => ["cut", `cut-${CORNER_NAMES[corner]}`]);
