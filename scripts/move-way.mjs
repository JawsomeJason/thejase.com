/* The card is checked in the pixels, because a second copy of it on the page has no box in the move. */
import sharp from "sharp";
import { readAt } from "./move-parts.mjs";

const MOMENTS = 41;
const NEAR = 14;
const EDGE = 3;   // px round an edge that are neither inside nor outside
const FEW = 40;   // pixels that may be wrong, for the smooth edge of a curve
const ON_CARD = ["tile-logo", "tile-work"];

const pixelsOf = async (picture) => {
  const { data, info } = await sharp(picture).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, ...info };
};
const pointsOf = (clip) => clip?.match(/polygon\((?:evenodd, ?)?(.*)\)/)?.[1].replaceAll("px", "");
/** White where the shapes are, grown or shrunk by EDGE, and black where one of the boxes lies. */
const maskOf = async ({ width, height }, shapes, ink, boxes = []) => {
  const drawn = shapes.map((points) => `<polygon points="${points}" fill="#fff" stroke="${ink}" stroke-width="${2 * EDGE}"/>`).join("");
  const holes = boxes.map(([x, y, wide, high]) => `<rect x="${x - EDGE}" y="${y - EDGE}" width="${Math.max(wide + 2 * EDGE, 0)}" height="${Math.max(high + 2 * EDGE, 0)}" fill="#000"/>`).join("");
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#000"/>${drawn}${holes}</svg>`)).greyscale().raw().toBuffer();
};
/** The fine line that a tab has inside its edge, and at the side where the frame begins. */
const lineOf = (tab) => [tab?.box, tab?.incoming].filter((box) => box?.every(Number.isFinite)).flatMap(([x, y, width, height]) => [[x + 9, y + 9, width - 18, 3], [x + 9, y + height - 12, width - 18, 3], [x + 9, y + 9, 3, height - 18], [x + width - 12, y + 9, 3, height - 18], [x, y, 6, height], [x + width - 6, y, 6, height]]);
const isGround = ({ data }, at, ground) => ground.every((part, i) => Math.abs(data[3 * at + i] - part) <= NEAR);
const spot = (found, width) => {
  const [xs, ys] = [found.map((at) => at % width), found.map((at) => Math.floor(at / width))];
  return `x ${Math.min(...xs)} to ${Math.max(...xs)}, y ${Math.min(...ys)} to ${Math.max(...ys)}`;
};

export async function faultsOnWay(page, way, top) {
  const faults = [];
  const ground = await page.evaluate(() => {
    const pen = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
    pen.fillStyle = getComputedStyle(document.documentElement, "::view-transition").getPropertyValue("--thejase-move-tile-ground");
    pen.fillRect(0, 0, 1, 1);
    return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
  });
  const sudden = await page.evaluate(() => _lever.held.filter(({ effect }) => !effect.pseudoElement && !effect.target.getRootNode().host).filter(({ effect }) => effect.getComputedTiming().duration < 30).map(({ animationName }) => animationName));
  for (const name of new Set(sudden)) faults.push(`${way}: the page changes at one blow while the move runs, by the animation ${name}`);

  const isCut = await page.evaluate(() => {
    const [card, picture] = [["image-pair", "tile-color"], ["group", "tile-work"]].map(([kind, name]) => getComputedStyle(document.documentElement, `::view-transition-${kind}(${name})`).clipPath);
    return _lever.names().includes("tile-frame") || card === picture;
  });
  if (!isCut) faults.push(`${way}: the picture is not cut by the outline of the card, so it can hang out of it`);

  const seen = [];
  for (let at = 0; at < MOMENTS; at++) {
    const share = Math.min(at / (MOMENTS - 1), 0.99999);
    const { groups } = await readAt(page, share);
    seen.push({ share, groups, picture: await page.screenshot() });
  }
  const shapesOf = ({ groups }) => ["tile-color", "tile-frame"].map((name) => pointsOf(groups[name]?.clip)).filter(Boolean);
  const pictures = await Promise.all(seen.map(({ picture }) => pixelsOf(picture)));
  /* Words and logos outside the card can have its color, or take it for a moment while they fade. They stand there at the start or at the end too. A second card would lie on paper as well. */
  const others = new Set();
  for (const end of [0, seen.length - 1]) {
    const mask = await maskOf(pictures[end], shapesOf(seen[end]), "#fff");
    for (let at = 0; at < mask.length; at++) if (mask[at] < 128 && [0, 1, 2].some((ink) => pictures[end].data[3 * at + ink] < 235)) others.add(at);
  }
  /* On the wall the card is a tile with a shine, or paper, and the page itself shows it in the other end. */
  const isPlainAt = (share) => (way === "in" ? share >= 0.25 && share < 0.99 : share > 0 && share <= 0.5);
  const wrong = { out: [], in: [] };
  for (const [at, { share, groups }] of seen.entries()) {
    const picture = pictures[at];
    const shapes = shapesOf(seen[at]);
    const outer = await maskOf(picture, shapes, "#fff");
    const out = [];
    for (let pixel = 0; pixel < outer.length; pixel++) if (outer[pixel] < 8 && !others.has(pixel) && isGround(picture, pixel, ground)) out.push(pixel);
    if (out.length > FEW) wrong.out.push([share, out, picture.width]);
    if (!isPlainAt(share)) continue;
    const things = Object.entries(groups).filter(([name]) => ON_CARD.includes(name) || /^tile-(part|on-[1-9])/.test(name)).flatMap(([, { box, incoming }]) => [box, incoming]).filter((box) => box.every(Number.isFinite));
    const inner = await maskOf(picture, shapes, "#000", [...things, ...lineOf(groups["tile-on-0"]), [0, 0, picture.width, top]]);
    const inside = [];
    for (let pixel = 0; pixel < inner.length; pixel++) if (inner[pixel] > 250 && !isGround(picture, pixel, ground)) inside.push(pixel);
    if (inside.length > FEW) wrong.in.push([share, inside, picture.width]);
  }
  const report = (list, what) => {
    if (!list.length) return;
    const [share, found, width] = list.reduce((most, one) => (one[1].length > most[1].length ? one : most));
    faults.push(`${way}: ${what} from ${Math.round(list[0][0] * 100)} to ${Math.round(list.at(-1)[0] * 100)} percent, most at ${Math.round(share * 100)}: ${found.length} pixels, ${spot(found, width)}`);
  };
  report(wrong.out, "the color of the card lies outside the moving card");
  report(wrong.in, "something else than the card shows in it");

  const edges = ([x, y, width, height]) => [x, y, x + width, y + height];
  const cardOf = (clip) => {
    const all = pointsOf(clip).split(",").map((point) => point.trim().split(/\s+/).map(Number));
    const [xs, ys] = [0, 1].map((axis) => all.map((point) => point[axis]));
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  for (const name of Object.keys(seen[0].groups).filter((name) => name.startsWith("tile-"))) {
    const tracks = { box: ({ box, clip }) => (name === "tile-color" ? cardOf(clip) : edges(box)), strength: ({ strengths }) => strengths };
    for (const [kind, read] of Object.entries(tracks)) {
      const rows = seen.map(({ groups }) => (groups[name] ? read(groups[name]) : null));
      if (rows.some((row) => !row || row.some((value) => !Number.isFinite(value)))) continue;
      for (const side of rows[0].keys()) {
        const steps = rows.slice(1).map((row, at) => Math.abs(row[side] - rows[at][side]));
        const [free, most] = kind === "box" ? [3, 2.2] : [0.45, 1];
        const jump = steps.findIndex((step, at) => step > free + (kind === "box" ? most * Math.max(steps[at - 1] ?? steps[at + 1], steps[at + 1] ?? steps[at - 1]) : 0));
        if (jump >= 0) faults.push(`${way}: the ${kind} of ${name} jumps by ${steps[jump].toFixed(1)} at ${Math.round(seen[jump + 1].share * 100)} percent`);
      }
    }
  }
  return faults;
}
