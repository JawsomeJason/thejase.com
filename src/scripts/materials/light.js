const calm = matchMedia("(prefers-reduced-motion: reduce)");
const inView = new Set();
const followers = new Set();
let pointer;
let waits = false;

const shows = (node) => Number(getComputedStyle(node).getPropertyValue("--thejase-foiled-strength")) > 0;
const clamp = (part) => Math.max(-1, Math.min(1, part));
const write = ({ style }, [x, y]) => {
  style.setProperty("--thejase-light-x", x.toFixed(3));
  style.setProperty("--thejase-light-y", y.toFixed(3));
};
const fromPage = (node) => {
  const { left, top, width, height } = node.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + height / 2];
  return pointer ? [clamp((pointer[0] - x) / (innerWidth * 0.6)), clamp((pointer[1] - y) / (innerHeight * 0.6))] : [clamp(y / innerHeight - 0.6), clamp(1 - (2 * y) / innerHeight)];
};
const fromPlace = (node) => {
  const { top, height } = node.getBoundingClientRect();
  return [-0.35, clamp(1 - (2 * top + height) / innerHeight)];
};
const lit = new WeakMap();
/** Moves the light on a thing a share of the way to the pointer, on the scale of the thing. Gives false when it is there. */
export function lightOn(node, share, elsewhere = fromPlace) {
  if (calm.matches) return false;
  const { left, top, width, height } = node.getBoundingClientRect();
  const isUnder = pointer && node.matches(":hover");
  const to = isUnder ? [clamp((2 * (pointer[0] - left)) / width - 1), clamp((2 * (pointer[1] - top)) / height - 1)] : elsewhere(node);
  const from = lit.get(node) ?? to;
  const isThere = Math.abs(to[0] - from[0]) + Math.abs(to[1] - from[1]) < 0.004;
  const now = isThere ? to : from.map((at, i) => at + (to[i] - at) * share);
  lit.set(node, now);
  write(node, now);
  return !isThere;
}
/** Where the pointer was last, in px of the window. Nothing before it has moved, or on a phone. */
export const pointerNow = () => pointer;
/** Calls back when the pointer or the page has moved. */
export const onLight = (then) => followers.add(then);

let then;
function shine(now) {
  const share = 1 - Math.exp(-Math.min(now - (then ?? now - 16), 50) / 60);
  then = now;
  const areTurning = [...inView].filter(shows).map((node) => lightOn(node, share, fromPage)).includes(true);
  waits = areTurning;
  if (areTurning) requestAnimationFrame(shine);
  else then = undefined;
}
const ask = () => {
  for (const follow of followers) follow();
  if (waits || !inView.size || calm.matches) return;
  waits = true;
  requestAnimationFrame(shine);
};
const shining = [...document.querySelectorAll(".foil-sheet, .word-ink")].filter((node) => !node.closest(".parallax") && getComputedStyle(node.parentElement).getPropertyValue("--thejase-ink") !== "hologram");
if (shining.length || document.querySelector(".parallax")) {
  const views = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) inView[isIntersecting ? "add" : "delete"](target);
  });
  for (const node of shining) views.observe(node);
  addEventListener("pointermove", ({ clientX, clientY, pointerType }) => {
    if (pointerType === "touch") return;
    pointer = [clientX, clientY];
    ask();
  }, { passive: true });
  addEventListener("scroll", ask, { passive: true });
}
