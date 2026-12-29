import { INSET, RADIUS, aroundShape, lineShape, ringShape, solid, type Cuts } from "./contour.ts";
import { PHONE_ROWS, TILE_NAMES, bitesOf, placeOf, standsOn, type Corner, type Place, type TileName } from "./places.ts";
import { JOB_BESIDE, WAYS } from "./ways.ts";

const GAP = "var(--thejase-spacing-gutter)";

/** The length of n of the `of` tracks that fill `full`, with a gap after each. */
const tracks = (n: number, of: number, full: string) => `((${full} - ${of - 1}*${GAP})/${of}*${n} + ${n}*${GAP})`;

const rule = (selector: string, said: Record<string, string>) => `${selector}{${Object.entries(said).map(([name, value]) => `${name}:${value}`).join(";")}}`;

const tile = (name: TileName) => (name === "yours" ? ".tile.yours" : `.tile[data-brand=${name}]`);
/** The color of a tile, its picture, its line and the ring of the keyboard follow one edge. */
const cutRules = (who: string, cuts: Cuts) => [
  rule(`${who}>a::before,${who} .face::before,${who} :is(.foil,.grooves,.under,.lift>i,.bevel)`, { "border-radius": "0", "clip-path": solid(0, cuts) }),
  rule(`${who}.leans :is(.foil,.grooves,.under)`, { "clip-path": solid(1, cuts) }),
  rule(`${who} .round`, { "clip-path": aroundShape(cuts) }),
  rule(`${who} .inner`, { "clip-path": solid(INSET, cuts) }),
  rule(`${who} .face::after`, { "clip-path": lineShape(cuts) }),
  rule(`${who}::after`, { "clip-path": ringShape(cuts) }),
];

/** The blank tile has a dashed edge, which a shape cannot draw. ContactForm.astro lays it round the bite from these three measures. */
const BORDER = "3px";
const blankRules = (who: string, cuts: Cuts, { columns, rows }: { columns: number; rows: number }, { wide, high }: Place) => [
  rule(`${who}:not([data-open])`, {
    "clip-path": solid(0, cuts),
    "--_bite-w": `calc(${tracks(columns, wide, `(100% + ${BORDER})`)})`,
    "--_bite-h": `calc(${tracks(rows, high, `(100% + ${BORDER})`)})`,
    "--_bite-r": `calc(${RADIUS} + ${GAP})`,
  }),
];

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
  const everyTile = ".tile[data-brand]";
  const sheets = [rule(`${everyTile} .face::after`, { "clip-path": lineShape() }), rule(".tile::after", { "clip-path": ringShape() })];

  for (const name of TILE_NAMES) {
    const { logoWidth } = placeOf(name);
    if (logoWidth) sheets.push(rule(`${tile(name)} .face`, { "--_w0": logoWidth }));
  }

  const wide: string[] = [];
  for (const name of TILE_NAMES) {
    const place = placeOf(name);
    const who = tile(name);
    const bites = Object.entries(bitesOf(name)) as [Corner, { columns: number; rows: number }][];
    const isOnAnother = TILE_NAMES.some((other) => standsOn(name, other));
    wide.push(rule(who, { "grid-area": areaOf(place), ...(isOnAnother && { "z-index": "var(--thejase-z-tile)" }) }));
    if (place.hasWideLogo) wide.push(rule(`${who} .face`, { "--_most": "max(560px,64cqw)" }));
    if (place.hologram) wide.push(rule(`${who}[id]`, { "--_shine": String(place.hologram) }));
    if (place.hasJobBeside) wide.push(within("@container tile (min-width:330px) and (min-height:180px)", [rule(`${who} .face`, JOB_BESIDE), rule(`${who} .job`, { "white-space": "normal" }), rule(`${who} .job>span`, { display: "block" }), rule(`${who} .job>i`, { display: "none" })]));
    if (!bites.length) continue;

    const cuts: Cuts = Object.fromEntries(
      bites.map(([corner, { columns, rows }]) => [
        corner,
        { width: tracks(columns, place.wide, "100%"), height: tracks(rows, place.high, "100%"), inner: `${RADIUS} + ${GAP}` },
      ]),
    );
    if (name === "yours") {
      wide.push(...blankRules(who, cuts, bites[0]![1], place));
      continue;
    }

    // The tile itself takes no pointer, so a press on the bite reaches the neighbor that stands in it.
    wide.push(rule(`${who},${who}>a`, { "pointer-events": "none" }), rule(`${who}>a::before`, { "pointer-events": "auto" }));
    wide.push(...cutRules(who, cuts));
    const ways = WAYS[name];
    if (!ways) continue;
    const { columns, rows } = bites[0]![1];
    const bite = [tracks(columns, place.wide, "100cqw"), tracks(rows, place.high, "100cqh")] as const;
    wide.push(rule(`${who} .face`, { ...ways.closed(...bite), ...ways.open(...bite) }));
    if (ways.withRoom) wide.push(within("@container tile (min-width:440px)", [rule(`${who} .face`, ways.withRoom(...bite))]));
    if (ways.fromTop) wide.push(rule(`${who}[data-from=top] .face`, ways.fromTop(...bite)));
  }
  sheets.push(within(WIDE, wide));

  sheets.push(within(NARROW, [rule(".wall", { "grid-template-rows": `minmax(296px,auto) ${PHONE_ROWS.map(([high]) => `${high}px`).join(" ")}` }), ...TILE_NAMES.map(phoneRule)]));
  return sheets.join("\n");
}
