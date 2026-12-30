
const page = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), touch = matchMedia("(hover: none)"), plain = matchMedia("(forced-colors: active), (prefers-contrast: more)");
const WEIGHT_MS = 110;
const TILE = 10;
const HOME_LEAN = 0.0042;

const NOT_ON_PAPER = "dialog, [popover], .screen";
const STEP = 12;
const SMALL = "a, button, input, textarea, .strip, .is-pressed-in, :is(a, button) > *";

const DARKEST = 0.3;
const PALE = 0.4;

const sheets = [], small = new Map(), inView = new Set(), lit = new Set();
let styles;
const read = (name) => Number(styles.getPropertyValue(name));
const home = () => [scrollX - innerWidth * 0.6, scrollY - innerHeight * 1.2];
let lamp, goal, then, waits = false, isHome = true, near = 0, isDirty = false, isRising = false;

const isTyping = () => document.activeElement?.matches("input:not([type=range], [type=checkbox], [type=radio]), textarea");
const ground = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
const colors = new Map();
const partsOf = (color) => {
  if (!colors.has(color)) {
    ground.fillStyle = color;
    ground.fillRect(0, 0, 1, 1);
    colors.set(color, [...ground.getImageData(0, 0, 1, 1).data].slice(0, 3).map((part) => part / 255));
  }
  return colors.get(color);
};
const tintOf = (node) => {
  const pull = Math.max(0, Math.min(1, Number(node.style.getPropertyValue("--thejase-pull"))));
  if (!pull) return [0, 0, 0, 0];
  const style = getComputedStyle(node), tint = Number(style.getPropertyValue("--thejase-formed-tint") || 0.7);
  return [...partsOf(style.getPropertyValue("--thejase-color-brand") || "#000").map((part) => part * 0.8), tint * pull];
};

function draw() {
  const height = read("--thejase-light-now"), reach = read("--thejase-light-reach");
  const steep = Math.min(0.8, TILE / Math.max(height - TILE, 1));
  const lean = HOME_LEAN + (steep - HOME_LEAN) * near;
  for (const sheet of sheets) sheet.draw({ at: lamp, lean, reach, soft: 0.95 - 0.61 * near, dark: 0.17 + (DARKEST - 0.17) * near, far: 1 + (PALE - 1) * near, wide: Math.hypot(innerWidth, innerHeight), foot: 0.07 + 0.03 * near, ink: [0.16, 0.18, 0.3] });
}
function turn() {
  const places = [...inView].map((node) => [node, node.getBoundingClientRect()]);
  for (const [node, { left, top, width, height }] of places) {
    const angle = isHome ? undefined : Math.round((Math.atan2(lamp[0] - scrollX - left - width / 2, scrollY + top + height / 2 - lamp[1]) * 180) / Math.PI / STEP) * STEP;
    if (small.get(node) === angle) continue;
    small.set(node, angle);
    const light = lit.has(node) ? "--thejase-lamp-azimuth" : "--thejase-light-azimuth";
    if (angle === undefined) node.style.removeProperty(light);
    else node.style.setProperty(light, `${angle}deg`);
  }
}
function frame(now) {
  const share = 1 - Math.exp(-Math.min(now - (then ?? now - 16), 50) / WEIGHT_MS), slow = 1 - (1 - share) ** 0.45;
  then = now;
  waits = false;
  const to = isHome ? home() : goal, [x, y] = [to[0] - lamp[0], to[1] - lamp[1]], isThere = Math.hypot(x, y) < 0.4 && Math.abs(Number(!isHome) - near) < 0.004;
  lamp = isThere ? [...to] : [lamp[0] + x * share, lamp[1] + y * share];
  near = isThere ? Number(!isHome) : near + (Number(!isHome) - near) * slow;
  if (isDirty) for (const sheet of sheets) sheet.color(tintOf);
  isDirty = false;
  draw();
  turn();
  if (isThere && !isRising) then = undefined;
  else ask();
}
function ask() {
  if (waits || !sheets.length) return;
  waits = true;
  requestAnimationFrame(frame);
}
const carry = (x, y) => {
  goal = [x + scrollX, y + scrollY];
  isHome = false;
  ask();
};

async function start() {
  const { sheetOn } = await import("./shade.js");
  /* The drawing holds what stands on the paper. What is pressed into it keeps its own shade, and CSS cannot select by a number. */
  for (const node of document.querySelectorAll(".formed")) if (Number(getComputedStyle(node).getPropertyValue("--thejase-formed-now")) < 0) node.classList.add("is-pressed-in");
  const things = [...document.querySelectorAll(".formed")].filter((node) => !node.matches(SMALL) && !node.closest(NOT_ON_PAPER) && !node.parentElement.closest(".formed"));
  const hosts = Map.groupBy(things, (node) => node.closest(".table") ?? document.body);
  for (const [host, nodes] of hosts) {
    const sheet = await sheetOn(host, nodes);
    if (!sheet) return;
    host.append(sheet.canvas);
    sheets.push(sheet);
  }
  const views = new IntersectionObserver((entries) => { for (const { target, isIntersecting } of entries) inView[isIntersecting ? "add" : "delete"](target); });
  for (const node of document.querySelectorAll(".formed")) if (node.matches(SMALL) && !node.closest(NOT_ON_PAPER)) views.observe(node);
  /* No selector finds a flag, so aspects/lit.css starts an animation on each lit thing. A thing that comes later says so with an event. */
  const meet = (name, node) => { if (name !== "lit" || lit.has(node) || node.closest(NOT_ON_PAPER)) return; lit.add(node); views.observe(node); };
  for (const { animationName, effect } of document.getAnimations()) meet(animationName, effect.target);
  document.addEventListener("animationstart", ({ animationName, target }) => meet(animationName, target));
  if (!sheets.length) return;   // a page with nothing that stands on its paper
  const [{ canvas }] = sheets;
  styles = getComputedStyle(canvas);
  lamp = home();
  const fit = () => { for (const sheet of sheets) { sheet.fit(); sheet.color(tintOf); } draw(); };
  fit();
  page.dataset.lamp = "";
  let refits, isFirst = true;
  const refit = () => { refits ??= requestAnimationFrame(() => { refits = undefined; fit(); }); };
  const sizes = new ResizeObserver(() => {
    if (isFirst) return void (isFirst = false);
    refit();
  });
  /* What sticks to the window moves over the page while somebody scrolls, so its shade is measured again. */
  const isStuck = (node) => node && (/sticky|fixed/.test(getComputedStyle(node).position) || isStuck(node.parentElement));
  if (things.some(isStuck)) addEventListener("scroll", refit, { passive: true });
  for (const node of [document.body, ...things]) sizes.observe(node);
  addEventListener("pointermove", ({ clientX, clientY, pointerType }) => { if (pointerType !== "touch" && !isTyping()) { page.dataset.lamp = "mouse"; carry(clientX, clientY); } }, { passive: true });
  document.addEventListener("pointerleave", () => { if (!isTyping()) { isHome = true; ask(); } });
  addEventListener("focusin", ({ target }) => {
    if (!target.matches(":focus-visible") || isTyping()) return;
    const { left, top, width, height } = target.getBoundingClientRect();
    page.dataset.lamp = "keys";   /* the lamp hangs over the thing with the focus until the mouse moves */
    carry(left + width / 2, top + height / 2);
  });
  addEventListener("scroll", ask, { passive: true });
  addEventListener("pull", () => { isDirty = true; ask(); });
  for (const kind of ["transitionrun", "transitionend", "transitioncancel"]) canvas.addEventListener(kind, ({ propertyName }) => {
    if (propertyName !== "--thejase-light-now") return;
    isRising = kind === "transitionrun";
    ask();
  });
}
if (!calm.matches && !touch.matches && !plain.matches && document.querySelector(".formed")) {
  if (document.readyState === "complete") start();
  else addEventListener("load", start, { once: true });
}
