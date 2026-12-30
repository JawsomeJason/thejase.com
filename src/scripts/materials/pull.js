import { lightOn, onLight } from "./light.js";
import { measurePart } from "./room.js";

const STIFF = 900, SLOWS = 60;
const LONGEST_STEP = 1 / 240;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const goalOf = (node) => Number(getComputedStyle(node).getPropertyValue("--thejase-pull-to"));
const things = [...document.querySelectorAll(".parallax:not(.parallax *)")].map((node) => ({ node, host: node.parentElement.closest(".formed:has(> .parallax)") ?? node.querySelector(":scope > .formed") ?? node, now: 0, speed: 0 }));
const partsOf = (node) => [...node.querySelectorAll("[data-parallax-parts]")].flatMap((layer) => {
  const roots = [layer, ...[...layer.children].map((child) => child.shadowRoot).filter(Boolean)];
  return JSON.parse(layer.dataset.parallaxParts).flatMap(([query, level, names]) => roots.flatMap((root) => [...root.querySelectorAll(query)]).map((part) => {
    part.part.add(...names.split(" "));
    part.style.setProperty("--thejase-parallax-level", level);
    return { part, layer };
  }));
});
const NUMBERS = ["--thejase-pull", "--thejase-light-x", "--thejase-light-y"];
const awake = new Set();
let then, next;

function swing(thing, goal, seconds) {
  if (calm.matches) Object.assign(thing, { now: goal, speed: 0 });
  for (let left = seconds; left > 0 && !calm.matches; left -= LONGEST_STEP) {
    const step = Math.min(left, LONGEST_STEP);
    thing.speed += ((goal - thing.now) * STIFF - thing.speed * SLOWS) * step;
    thing.now += thing.speed * step;
  }
  if (Math.abs(goal - thing.now) < 0.002 && Math.abs(thing.speed) < 0.02) Object.assign(thing, { now: goal, speed: 0 });
  return thing.now !== goal;
}

function frame(now) {
  /* The time of a frame can lie before the event that asked for it. */
  const seconds = Math.min(Math.max(now - then, 0) / 1000, 0.05);
  then = now;
  const goals = new Map([...awake].map((thing) => [thing, goalOf(thing.node)]));
  for (const [thing, goal] of goals) {
    const { node, host } = thing;
    const isResting = thing.now === 0;
    const isMoving = swing(thing, goal, seconds * thing.speedUp);
    const isTurning = goal > 0 && lightOn(host, 1 - Math.exp(-seconds / 0.06));
    host.style.setProperty("--thejase-pull", thing.now.toFixed(4));
    node.classList.toggle("is-pulled", thing.now !== 0);
    thing.parts ??= partsOf(node);
    if (isResting) for (const { part, layer } of thing.parts) measurePart(part, layer);
    for (const { part } of thing.parts) {
      for (const name of NUMBERS) part.style.setProperty(name, host.style.getPropertyValue(name));
    }
    if (!isMoving && !isTurning && now > thing.until) awake.delete(thing);
  }
  dispatchEvent(new CustomEvent("pull", { detail: [...goals.keys()].map(({ host }) => host) }));
  next = awake.size ? requestAnimationFrame(frame) : undefined;
}
/* Safari gives the new style of a hovered link some frames after the event, and no event when it comes. So a thing looks a little longer. */
const LOOKS_MS = 120;
const wake = (thing) => {
  thing.speedUp = Math.min(10, Math.max(0.1, Number(getComputedStyle(thing.node).getPropertyValue("--thejase-pull-speed") || 1) || 1));
  thing.until = performance.now() + LOOKS_MS;
  awake.add(thing);
  if (next) return;
  then = performance.now();
  next = requestAnimationFrame(frame);
};

for (const thing of things) for (const kind of ["pointerenter", "pointerleave", "focusin", "focusout", "transitionend"]) thing.node.addEventListener(kind, () => wake(thing), { passive: true });
/* A pointer can stand on a thing before this script comes, or since the page was left. Then no event says that it enters. */
for (const thing of things) {
  thing.node.addEventListener("pointermove", () => { if (!thing.now) wake(thing); }, { passive: true });
  if (goalOf(thing.node)) wake(thing);
}
if (things.length) onLight(() => { for (const thing of things) if (thing.now) wake(thing); });
