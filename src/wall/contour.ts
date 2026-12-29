import type { Corner } from "./places.ts";

export const RADIUS = "var(--thejase-radius-tile)";
export const INSET = "var(--_inset)";

/** A square bite: its width, its height and the radius of the corner inside it, as CSS lengths. */
interface Bite {
  width: string;
  height: string;
  inner: string;
}

export type Cuts = Partial<Record<Corner, Bite>>;
type Point = [x: string, y: string];
type Step = [how: string, x: string, y: string];

const LINE = "to";

/** The edge of a tile, moved in by `inset`. A negative number of px moves it out. */
function contour(inset: number | string, cuts: Cuts = {}): string {
  const edge = typeof inset === "string" ? inset : `${inset}px`;
  const radius = inset ? `(${RADIUS} - ${edge})` : RADIUS;
  const far = `100% - ${edge}`;
  const none = "0px";

  const corner = (name: Corner, left: string, top: string, arrives: "along" | "down"): Step[] => {
    const x = (length: string) => `calc(${left} ${name[1] === "l" ? "+" : "-"} (${length}))`;
    const y = (length: string) => `calc(${top} ${name[0] === "t" ? "+" : "-"} (${length}))`;
    const cut = cuts[name];
    if (!cut) {
      const [first, last]: Point[] = [
        [x(radius), y(none)],
        [x(none), y(radius)],
      ];
      const [start, end] = arrives === "along" ? [first!, last!] : [last!, first!];
      return [
        [LINE, ...start],
        [`calc(${radius}) cw`, ...end],
      ];
    }
    const { width, height } = cut;
    const inner = inset ? `${cut.inner} + ${edge}` : cut.inner;
    if (arrives === "down")
      return [
        [LINE, x(none), y(`${height} + ${radius}`)],
        [`calc(${radius}) cw`, x(radius), y(height)],
        [LINE, x(`${width} - (${inner})`), y(height)],
        [`calc(${inner}) ccw`, x(width), y(`${height} - (${inner})`)],
        [LINE, x(width), y(radius)],
        [`calc(${radius}) cw`, x(`${width} + ${radius}`), y(none)],
      ];
    return [
      [LINE, x(`${width} + ${radius}`), y(none)],
      [`calc(${radius}) cw`, x(width), y(radius)],
      [LINE, x(width), y(`${height} - (${inner})`)],
      [`calc(${inner}) ccw`, x(`${width} - (${inner})`), y(height)],
      [LINE, x(radius), y(height)],
      [`calc(${radius}) cw`, x(none), y(`${height} + ${radius}`)],
    ];
  };

  const steps = [...corner("tl", edge, edge, "down"), ...corner("tr", far, edge, "along"), ...corner("br", far, far, "down"), ...corner("bl", edge, far, "along")];
  const [first, ...rest] = steps;
  const drawn = rest.map(([how, x, y]) => (how === LINE ? `line to ${x} ${y}` : `arc to ${x} ${y} of ${how}`));
  return [`from ${first![1]} ${first![2]}`, ...drawn, "close"].join(", ");
}

const between = (outer: string, inner: string) => `shape(evenodd ${outer}, move to ${inner.replace(/^from /, "")})`;
export const solid = (inset: number | string, cuts?: Cuts) => `shape(${contour(inset, cuts)})`;
/** The thin line inside a tile. */
export const lineShape = (cuts?: Cuts) => between(contour(INSET, cuts), contour(`(${INSET} + 1.5px)`, cuts));
export const aroundShape = (cuts?: Cuts) => between("from -40px -40px, line to calc(100% + 40px) -40px, line to calc(100% + 40px) calc(100% + 40px), line to -40px calc(100% + 40px), close", contour(0, cuts));
/** The ring of the keyboard: 2px thick, 2px outside the tile. */
export const ringShape = (cuts?: Cuts) => `${between(contour(-4, cuts), contour(-2, cuts))} padding-box`;
