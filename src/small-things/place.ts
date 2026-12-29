export interface Box { name: string; width: number; height: number }
export interface Placed extends Box { x: number; y: number }
interface Table { width: number; gap: number; nameHeight: number; heading: { width: number; height: number } }

const TRIES = 6000;
const seededRandom = (seed: number) => () => ((seed = (seed * 48271) % 2147483647) / 2147483647);

const overlaps = (from: number, size: number, otherFrom: number, otherSize: number, gap: number) => from < otherFrom + otherSize + gap && otherFrom < from + size + gap;

function lay(boxes: Box[], { width, gap, heading }: Table): Placed[] {
  const placed: Placed[] = [{ name: "", x: 0, y: 0, ...heading }];
  for (const box of boxes) {
    const starts = [0, width - box.width, ...placed.flatMap(({ x, width }) => [x + width + gap, x - gap - box.width])].filter((x) => x >= 0 && x <= width - box.width);
    const spots = starts.map((x) => ({ x, y: Math.max(0, ...placed.filter((other) => overlaps(x, box.width, other.x, other.width, gap)).map((other) => other.y + other.height + gap)) }));
    placed.push({ ...box, ...spots.reduce((best, spot) => (spot.y < best.y - 0.01 ? spot : best)) });
  }
  // Each thing takes a part of the room at its sides, so that nothing stands in columns. One that is alone in its row stands left or right in turn.
  for (const [at, box] of placed.slice(1).entries()) {
    const beside = placed.filter((other) => other !== box && overlaps(box.y, box.height, other.y, other.height, gap));
    const left = Math.max(0, ...beside.filter(({ x }) => x < box.x).map(({ x, width }) => x + width + gap));
    const right = Math.min(width, ...beside.filter(({ x }) => x > box.x).map(({ x }) => x - gap));
    const room = right - left - box.width;
    if (!beside.length) box.x = at % 2 ? room : 0;
    else box.x = left + room * (left === 0 ? 0.2 : right === width ? 0.8 : 0.5);
  }
  return placed.slice(1);
}

export const heightOf = (placed: Placed[]) => Math.max(...placed.map(({ y, height }) => y + height));

/** How often the Tab key goes back up and to the left. It comes from the name at the foot of one thing to the control in the next. */
const jumps = (placed: Placed[], { nameHeight }: Table) =>
  placed.filter((next, at) => {
    const last = placed[at - 1];
    return last && next.y + next.height * 0.3 < last.y + last.height - nameHeight && next.x < last.x + 10;
  }).length;

function emptyAtFoot(placed: Placed[], { width }: Table) {
  const end = heightOf(placed);
  let empty = 0;
  for (let x = 1; x < width; x += 2) empty += end - Math.max(0, ...placed.filter((box) => x >= box.x && x <= box.x + box.width).map(({ y, height }) => y + height));
  return (empty * 2) / width;
}

export function placeForTwoTables(first: Box[], others: Box[], table: Table, second: Table): Placed[] {
  const random = seededRandom(47);
  let best: Placed[] = [], least = Infinity;
  for (let i = 0; i < TRIES; i++) {
    const rest = others.map((box) => ({ box, at: random() })).sort((a, b) => a.at - b.at).map(({ box }) => box);
    const placed = lay([...first, ...rest], table).toSorted((a, b) => a.y + a.height - (b.y + b.height) || a.x - b.x);
    const cost = heightOf(placed) + emptyAtFoot(placed, table) + 40 * (jumps(placed, table) + jumps(lay(placed, second), second));
    if (cost < least) [best, least] = [placed, cost];
  }
  return best;
}

export const placeInOrder = lay;
