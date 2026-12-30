const page = document.documentElement;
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
const lit = new WeakMap();
/** Moves the light on a thing a share of the way to the pointer, on the scale of the thing. Gives false when it is there. */
export function lightOn(node, share) {
  if (calm.matches) return false;
  const { left, top, width, height } = node.getBoundingClientRect();
  const isUnder = pointer && node.matches(":hover");
  const to = isUnder ? [clamp((2 * (pointer[0] - left)) / width - 1), clamp((2 * (pointer[1] - top)) / height - 1)] : [-0.35, clamp(1 - (2 * top + height) / innerHeight)];
  const from = lit.get(node) ?? to;
  const isThere = Math.abs(to[0] - from[0]) + Math.abs(to[1] - from[1]) < 0.004;
  const now = isThere ? to : from.map((at, i) => at + (to[i] - at) * share);
  lit.set(node, now);
  write(node, now);
  return !isThere;
}
/** Calls back when the pointer or the page has moved. */
export const onLight = (then) => followers.add(then);

function shine() {
  waits = false;
  for (const node of [...inView].filter(shows)) write(node, fromPage(node));
}
const ask = () => {
  for (const follow of followers) follow();
  if (waits || !inView.size || calm.matches) return;
  waits = true;
  requestAnimationFrame(shine);
};
const shining = [...document.querySelectorAll(".foiled")].filter((node) => !node.closest(".parallax"));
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

let rests;
/** Turns the lamp. `near` follows at once and the rest of the page when the knob stands still, because it is mostly out of view then. */
export function turnLamp(angle, near = page) {
  near.style.setProperty("--thejase-light-direction", `${angle}deg`);
  dispatchEvent(new CustomEvent("lamp", { detail: near }));
  clearTimeout(rests);
  rests = setTimeout(() => {
    page.style.setProperty("--thejase-light-direction", `${angle}deg`);
    dispatchEvent(new CustomEvent("lamp"));
  }, 200);
}
