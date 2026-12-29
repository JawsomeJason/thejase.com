import { PHONE_ROWS, TILE_NAMES, placeOf, standsOn, type Place, type TileName } from "./places.ts";

const rule = (selector: string, said: Record<string, string>) => `${selector}{${Object.entries(said).map(([name, value]) => `${name}:${value}`).join(";")}}`;

const tile = (name: TileName) => `.tile[data-brand=${name}]`;

const WIDE = "@media (min-width:761px)";
const NARROW = "@media (max-width:760px)";
const within = (condition: string, rules: string[]) => `${condition}{\n${rules.join("\n")}\n}`;

const areaOf = ({ row, column, high, wide }: Place) => `${row}/${column}/span ${high}/span ${wide}`;

/** The headline has the first row of a phone. */
function phoneRule(name: TileName): string {
  const rows = PHONE_ROWS.flatMap(([, tiles], at) => (tiles.includes(name) ? [{ tiles, row: at + 2 }] : []));
  const { tiles, row } = rows[0]!;
  const wide = 4 / tiles.length;
  return rule(tile(name), { "grid-area": `${row}/${tiles.indexOf(name) * wide + 1}/span ${rows.length}/span ${wide}` });
}

/** Every rule of the wall that follows from where the tiles stand. */
export function wallShapes(): string {
  const sheets: string[] = [];

  for (const name of TILE_NAMES) {
    const { logoWidth } = placeOf(name);
    if (logoWidth) sheets.push(rule(`${tile(name)} .face`, { "--_w0": logoWidth }));
  }

  const wide: string[] = [];
  for (const name of TILE_NAMES) {
    const place = placeOf(name);
    const who = tile(name);
    const isOnAnother = TILE_NAMES.some((other) => standsOn(name, other));
    wide.push(rule(who, { "grid-area": areaOf(place), ...(isOnAnother && { "z-index": "var(--thejase-z-tile)" }) }));
    if (place.hasWideLogo) wide.push(rule(`${who} .face`, { "--_most": "max(560px,64cqw)" }));
  }
  sheets.push(within(WIDE, wide));

  sheets.push(within(NARROW, [rule(".wall", { "grid-template-rows": `minmax(296px,auto) ${PHONE_ROWS.map(([high]) => `${high}px`).join(" ")}` }), ...TILE_NAMES.map(phoneRule)]));
  return sheets.join("\n");
}
