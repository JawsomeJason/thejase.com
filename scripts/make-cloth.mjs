/**
 * Draws the cloth of the site: the pores that lie on the paper, and the raised threads on which printed ink is thin. Both come from one weave, so their threads never lie apart.
 * Run after a change of a number here: node scripts/make-cloth.mjs
 */
import path from "node:path";
import sharp from "sharp";
import { weave } from "./cloth/weave.mjs";

const PAPER = path.join(import.meta.dirname, "../src/assets/paper");
const TILE = 256;
const THREAD = 2.5, UNEVEN = 0.17, PORES = 0.1;   // the threads are a little finer than those of the linen 1929.907 in the Cleveland Museum of Art
const size = TILE * 2, light = weave({ size, pitch: THREAD * 2, uneven: UNEVEN, depth: PORES });

function raised() {
  const sorted = Float32Array.from(light).sort(), [low, high] = [0.55, 0.98].map((part) => sorted[Math.floor(part * sorted.length)]);
  return light.map((v) => Math.min(1, Math.max(0, (v - low) / (high - low))) ** 2);
}
function strips(high) {
  let across = new Float32Array(size).fill(1), down = new Float32Array(size).fill(1);
  const fit = (other, at) => { const square = other.reduce((sum, v) => sum + v * v, 0); return Float32Array.from({ length: size }, (_, i) => { let sum = 0; for (let k = 0; k < size; k++) sum += high[at(i, k)] * other[k]; return sum / square; }); };
  for (let round = 0; round < 40; round++) { across = fit(down, (x, y) => y * size + x); down = fit(across, (y, x) => y * size + x); }
  const even = Math.sqrt(Math.max(...down) / Math.max(...across)), HIGHER = 1.17;
  return [across.map((v) => Math.min(1, v * even * HIGHER)), down.map((v) => Math.min(1, (v / even) * HIGHER))];
}

const picture = (alphas, width, height) => sharp(Buffer.from(Uint8Array.from({ length: alphas.length * 4 }, (_, i) => (i % 4 === 3 ? Math.round(255 * alphas[i >> 2]) : 0))), { raw: { width, height, channels: 4 } });
const [across, down] = strips(raised());
await picture(light.map((v) => 1 - v), size, size).avif({ quality: 80, effort: 6 }).toFile(path.join(PAPER, "cloth.avif"));
await picture(across, size, 1).webp({ lossless: true, effort: 6 }).toFile(path.join(PAPER, "cloth-warp.webp"));
await picture(down, 1, size).webp({ lossless: true, effort: 6 }).toFile(path.join(PAPER, "cloth-weft.webp"));
