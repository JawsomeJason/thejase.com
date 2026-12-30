export interface Box { name: string; width: number; height: number }
export interface Placed extends Box { x: number; y: number }
export interface Table { width: number; gap: number; nameHeight: number; heading: { width: number; height: number }; /** Two things that are read together stand beside each other. */ pair?: [string, string] }

const STARTS = 6;
const STEPS = 12000;
const HOTTEST = 60;
const SAMPLE = 8;
const seededRandom = (seed: number) => () => ((seed = (seed * 48271) % 2147483647) / 2147483647);

const overlap = (from: number, size: number, otherFrom: number, otherSize: number) => Math.min(from + size, otherFrom + otherSize) - Math.max(from, otherFrom);
const distance = (box: Placed, x: number, y: number) => Math.hypot(Math.max(box.x - x, 0, x - box.x - box.width), Math.max(box.y - y, 0, y - box.y - box.height));

/** The order of the Tab key on a table that is free to choose it: by the foot of each thing. */
export const byFoot = (a: Placed, b: Placed) => a.y + a.height - (b.y + b.height) || a.x - b.x;

export const heightOf = (placed: Placed[]) => Math.max(...placed.map(({ y, height }) => y + height));

/** The Tab key goes from the name at the foot of one thing to the control in the next. It should not go back up and to the left. */
const jumpsBack = (last: Placed, next: Placed, nameHeight: number) => next.y + next.height * 0.16 < last.y + last.height - nameHeight && next.x < last.x + 10;

/** How uneven the table is: gaps that differ from the wanted one, empty spots, and height. */
function unevenness(all: Placed[], { width, gap, nameHeight, pair }: Table, isOrdered: boolean) {
  const end = heightOf(all);
  let cost = end * 6;
  // The first two things of the list open the table.
  if (!isOrdered) cost += (all[1]!.y + (all[2]?.y ?? 0)) * 3;
  const stops = isOrdered ? all.slice(1) : all.slice(1).sort(byFoot);
  for (let at = 1; at < stops.length; at++) if (jumpsBack(stops[at - 1]!, stops[at]!, nameHeight)) cost += 200;
  for (const [at, box] of all.entries()) {
    let right = Infinity, below = Infinity, isFirstInRow = true;
    for (const [i, other] of all.entries()) {
      if (other === box) continue;
      const besides = { x: Math.max(other.x - box.x - box.width, box.x - other.x - other.width), y: Math.max(other.y - box.y - box.height, box.y - other.y - other.height) };
      if (i > at) cost += Math.max(0, gap - Math.max(besides.x, besides.y)) ** 2 * 12;
      if (other.x > box.x && overlap(box.y, box.height, other.y, other.height) > 0) right = Math.min(right, besides.x);
      if (other.x < box.x && overlap(box.y, box.height, other.y, other.height) > 0) isFirstInRow = false;
      if (other.y > box.y && overlap(box.x, box.width, other.x, other.width) > 0) below = Math.min(below, besides.y);
    }
    const toEdge = width - box.x - box.width;
    cost += right === Infinity ? toEdge ** 2 : (right - gap) ** 2;
    if (isFirstInRow) cost += box.x ** 2;
    if (below < Infinity) cost += (below - gap) ** 2;
  }
  const [one, two] = all.filter(({ name }) => pair?.includes(name));
  if (one && two) {
    const apart = Math.max(one.x - two.x - two.width, two.x - one.x - one.width), above = Math.max(one.y - two.y - two.height, two.y - one.y - one.height);
    cost += (Math.max(0, apart - gap) + Math.max(0, above - gap)) ** 2 * 12 + (apart > 0 ? 0 : 400);
  }
  for (let x = SAMPLE / 2; x < width; x += SAMPLE)
    for (let y = SAMPLE / 2; y < end; y += SAMPLE) {
      const nearest = Math.min(...all.map((box) => distance(box, x, y)));
      cost += Math.max(0, nearest - gap * 0.8) ** 2 * 1.2;
    }
  return cost;
}

/** Moves and swaps the boxes at random, and keeps what makes the table more even. Early on it also keeps some moves that do not, so that it does not get stuck. */
export function placeEvenly(boxes: Box[], table: Table, { isOrdered = false } = {}): Placed[] {
  const random = seededRandom(89);
  const heading: Placed = { name: "", x: 0, y: 0, ...table.heading };
  const area = boxes.reduce((sum, { width, height }) => sum + (width + table.gap) * (height + table.gap), 0);
  let best: Placed[] = [], least = Infinity;
  for (let start = 0; start < STARTS; start++) {
    let now: Placed[] = [heading, ...boxes.map((box, at) => ({ ...box, x: random() * (table.width - box.width), y: ((isOrdered ? at / boxes.length : random()) * area) / table.width }))];
    let cost = unevenness(now, table, isOrdered);
    for (let step = 0; step < STEPS; step++) {
      const heat = HOTTEST * (1 - step / STEPS) ** 2 + 0.01;
      const reach = 1 + (30 * heat) / HOTTEST;
      const next = [...now];
      const [one, two] = [0, 1].map(() => 1 + Math.floor(random() * boxes.length)) as [number, number];
      const moved = now[one]!, other = now[two]!;
      if (random() < 0.12) {
        next[one] = { ...moved, x: Math.min(other.x, table.width - moved.width), y: other.y };
        next[two] = { ...other, x: Math.min(moved.x, table.width - other.width), y: moved.y };
      } else {
        const x = moved.x + (random() - 0.5) * reach, y = moved.y + (random() - 0.5) * reach;
        next[one] = { ...moved, x: Math.max(0, Math.min(table.width - moved.width, x)), y: Math.max(0, y) };
      }
      const nextCost = unevenness(next, table, isOrdered);
      if (nextCost > cost && random() >= Math.exp((cost - nextCost) / heat)) continue;
      [now, cost] = [next, nextCost];
      if (cost < least) [best, least] = [now, cost];
    }
  }
  return best.slice(1);
}

const overlaps = (from: number, size: number, otherFrom: number, otherSize: number, gap: number) => from < otherFrom + otherSize + gap && otherFrom < from + size + gap;

export function placeInOrder(boxes: Box[], { width, gap }: Pick<Table, "width" | "gap">): Placed[] {
  const placed: Placed[] = [];
  for (const box of boxes) {
    const starts = [0, width - box.width, ...placed.flatMap(({ x, width }) => [x + width + gap, x - gap - box.width])].filter((x) => x >= 0 && x <= width - box.width);
    const spots = starts.map((x) => ({ x, y: Math.max(0, ...placed.filter((other) => overlaps(x, box.width, other.x, other.width, gap)).map((other) => other.y + other.height + gap)) }));
    placed.push({ ...box, ...spots.reduce((best, spot) => (spot.y < best.y - 0.01 ? spot : best)) });
  }
  // Each thing takes a part of the room at its sides, so that nothing stands in columns. One that is alone in its row stands left or right in turn.
  for (const [at, box] of placed.entries()) {
    const beside = placed.filter((other) => other !== box && overlaps(box.y, box.height, other.y, other.height, gap));
    const left = Math.max(0, ...beside.filter(({ x }) => x < box.x).map(({ x, width }) => x + width + gap));
    const right = Math.min(width, ...beside.filter(({ x }) => x > box.x).map(({ x }) => x - gap));
    const room = right - left - box.width;
    if (!beside.length) box.x = at % 2 ? room : 0;
    else box.x = left + room * (left === 0 ? 0.2 : right === width ? 0.8 : 0.5);
  }
  return placed;
}
