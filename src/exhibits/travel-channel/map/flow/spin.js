import { cities } from "../data/cities.js";
import { here } from "./history.js";

const FIRST = "Asia/Japan/Tokyo";
let deck = [FIRST];

const shuffled = (list) => list.map((item) => [Math.random(), item]).sort(([a], [b]) => a - b).map(([, item]) => item);

export function spin() {
  const [current] = here().split("?");
  deck = deck.filter((path) => path !== current);
  if (!deck.length) deck = shuffled(Object.keys(cities).filter((path) => path !== current));
  return `${deck.pop()}?globe=yes`;
}

export function resetGlobe() {
  deck = [FIRST];
}
