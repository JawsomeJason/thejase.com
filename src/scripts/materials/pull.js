import { lightOn, onLight } from "./light.js";

const STIFF = 210, SLOWS = 22;
const LONGEST_STEP = 1 / 60;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const goalOf = (node) => Number(getComputedStyle(node).getPropertyValue("--thejase-pull-to"));
const things = [...document.querySelectorAll(".parallax:not(.parallax *)")].map((node) => ({ node, host: node.parentElement.closest(".formed:has(> .parallax)") ?? node, now: 0, speed: 0 }));
const partsOf = (node) => [...node.querySelectorAll("[data-parallax-part]")].flatMap((layer) => {
  const roots = [layer, ...[...layer.children].map((child) => child.shadowRoot).filter(Boolean)];
  return roots.flatMap((root) => [...root.querySelectorAll(layer.dataset.parallaxPart)]);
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
  const seconds = Math.min((now - then) / 1000, 0.05);
  then = now;
  const goals = new Map([...awake].map((thing) => [thing, goalOf(thing.node)]));
  for (const [thing, goal] of goals) {
    const { node, host } = thing;
    const isMoving = swing(thing, goal, seconds);
    const isTurning = goal > 0 && lightOn(host, 1 - Math.exp(-seconds / 0.06));
    host.style.setProperty("--thejase-pull", thing.now.toFixed(4));
    node.classList.toggle("is-pulled", thing.now !== 0);
    thing.parts ??= partsOf(node);
    for (const part of thing.parts) {
      part.part.add("near");
      for (const name of NUMBERS) part.style.setProperty(name, host.style.getPropertyValue(name));
    }
    if (!isMoving && !isTurning) awake.delete(thing);
  }
  dispatchEvent(new CustomEvent("pull", { detail: [...goals.keys()].map(({ host }) => host) }));
  next = awake.size ? requestAnimationFrame(frame) : undefined;
}
const wake = (thing) => {
  awake.add(thing);
  if (next) return;
  then = performance.now();
  next = requestAnimationFrame(frame);
};

for (const thing of things) for (const kind of ["pointerenter", "pointerleave", "focusin", "focusout", "transitionend"]) thing.node.addEventListener(kind, () => wake(thing), { passive: true });
if (things.length) onLight(() => { for (const thing of things) if (thing.now) wake(thing); });
