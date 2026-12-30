import { cities } from "../data/cities.js";
import { here } from "./history.js";
import { wait } from "./window.js";

const FIRST = "Asia/Japan/Tokyo";
let deck = [];
let last;

const shuffled = (list) => list.map((item) => [Math.random(), item]).sort(([a], [b]) => a - b).map(([, item]) => item);

const addressOf = (path) => `${path}?globe=yes`;

function draw() {
  const [current] = here().split("?");
  const isNew = (path) => path !== last && path !== current;
  if (!deck.some(isNew)) deck = shuffled(Object.keys(cities).filter((path) => cities[path].greeting));
  return deck.find(isNew);
}

export const coming = () => addressOf(draw());

export function spin() {
  last = wait.playing ? FIRST : draw();
  deck = deck.filter((path) => path !== last);
  return addressOf(last);
}
