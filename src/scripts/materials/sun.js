const page = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), touch = matchMedia("(hover: none)"), plain = matchMedia("(forced-colors: active), (prefers-contrast: more)");
const WEIGHT_MS = 110;
const NEAR_PX = 200;   // so far from the pointer the sun has gone two thirds of its way down
const SIDE_STEP = 2, HEIGHT_STEP = 2;   // degrees. One step moves the shade of a button by a quarter of a pixel
const DEGREE = Math.PI / 180;

const NOT_ON_PAPER = "dialog, [popover], .screen";
const SMALL = "a, button, input, textarea, .strip, :is(a, button) > *";
const STANDS = ".tile:not([data-open]), .sticker, .field";

const turning = new Set(), sinking = new Set(), swollen = new Set();
const sheets = [], inView = new Set(), told = new WeakMap(), relieved = new Set();
/* The sun stands at a place of the page, and each thing sees it from its own side. Without a pointer it stands far out at the top left. Where it never moves it is so far away that every thing of the page has it on the same side, the 330 degrees of CSS, however far somebody has scrolled. */
const FAR_PX = 1e5;
const home = () => isStill ? [-FAR_PX * Math.sin(30 * DEGREE), -FAR_PX * Math.cos(30 * DEGREE)] : [scrollX - innerWidth * 0.6, scrollY - innerHeight * 1.2];
let sun, goal, then, waits = false, isHome = true, isDirty = false, isStill = false, longest = 2.4;
let light = {};
const WARM_LIGHT = [0.97, 0.945, 0.935];   // the middle of --thejase-paper-light-warm

const TYPES_MS = 1200;
let typed = -TYPES_MS;
const isInField = () => document.activeElement?.matches("input:not([type=range], [type=checkbox], [type=radio]), textarea");
/* A field can have the focus with nobody at the keys, as on the way home from the contact page. Then the light follows the mouse. */
const isTyping = () => performance.now() - typed < TYPES_MS && isInField();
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

const readSun = () => {
  const root = getComputedStyle(page), number = (name) => parseFloat(root.getPropertyValue(name));
  const grazes = !isStill && number("--thejase-paper-hills") > 0;
  if (grazes || "grazes" in page.dataset) import("./graze.js").then(({ graze }) => graze(grazes));
  longest = 1 / Math.tan(number("--thejase-light-lowest") * DEGREE);
  light = { haze: Math.tan(number("--thejase-light-size") * DEGREE), share: number("--thejase-light-share"), rim: number("--thejase-edge-width"), hour: partsOf(root.getPropertyValue("--thejase-light-color")), dark: partsOf(root.getPropertyValue("--thejase-shade-color")), shine: partsOf(root.getPropertyValue("--thejase-shine-color")) };
  if (sheets.length) page.dataset.draws = "paper"; else delete page.dataset.draws;
};
const printOf = (node) => {
  const pull = Math.max(0, Math.min(1, Number(node.style.getPropertyValue("--thejase-pull"))));
  return pull ? [...partsOf(getComputedStyle(node).getPropertyValue("--thejase-relief-print")), 1] : [0, 0, 0, 0];
};

function draw(part) {
  for (const sheet of sheets) sheet.draw(part, { ...light, longest, near: NEAR_PX, at: sun, paper: sheet.paper.map((color, at) => color * light.hour[at] * WARM_LIGHT[at]) });
}
/* CSS draws the buttons and all that lies on no sheet by the same sun. It is written on each of them that can be seen, because on <html> it would work out the style of the whole page in each frame. */
function tell() {
  const round = (angle, step) => Math.round(angle / DEGREE / step) * step;
  const places = [...inView].map((node) => [node, node.getBoundingClientRect()]);
  for (const [node, { left, top, width, height }] of places) {
    const [x, y] = [sun[0] - scrollX - left - width / 2, sun[1] - scrollY - top - height / 2], far = Math.hypot(x, y);
    const side = far < 1 ? 0 : round(Math.atan2(x, -y), SIDE_STEP), up = Math.max(round(Math.atan2(Math.hypot(far, NEAR_PX), longest * far), HEIGHT_STEP), HEIGHT_STEP), now = swollen.has(node) ? `${side}` : `${side} ${up}`;
    if (told.get(node) === now) continue;
    told.set(node, now);
    node.style.setProperty("--thejase-light-azimuth", `${side}deg`);
    if (!swollen.has(node)) node.style.setProperty("--thejase-light-altitude", `${up}deg`);
  }
}
function recolor() {
  if (isDirty) for (const sheet of sheets) sheet.print(printOf);
  isDirty = false;
}
function frame(now) {
  const share = 1 - Math.exp(-Math.min(now - (then ?? now - 16), 50) / WEIGHT_MS);
  then = now;
  waits = false;
  const to = isHome ? home() : goal, left = to.map((part, at) => part - sun[at]), isThere = Math.hypot(...left) < 0.4;
  sun = isThere ? [...to] : sun.map((part, at) => part + left[at] * share);
  if (turning.size) for (const sheet of sheets) sheet.arrange();
  recolor();
  if (sinking.size) for (const sheet of sheets) sheet.rise();
  draw();
  tell();
  if (isThere && !sinking.size && !turning.size) then = undefined;
  else ask();
}
function ask() {
  if (waits) return;
  waits = true;
  requestAnimationFrame(frame);
}
const carry = (x, y) => {
  goal = [x + scrollX, y + scrollY];
  isHome = false;
  ask();
};
const goHome = () => { isHome = true; ask(); };

const say = (place) => { if (sheets.length) page.dataset.sun = place; };

const reliefOf = (node) => getComputedStyle(node).getPropertyValue("--thejase-relief");
const isSwollen = (node) => /swollen|raised/.test(reliefOf(node));

async function start() {
  /* No selector finds a flag, so aspects/lit.css starts an animation on each thing with a relief. A hundred animations cost a third of the time of a frame, so each of them ends once the script knows its thing. */
  const views = new IntersectionObserver((entries) => { for (const { target, isIntersecting } of entries) inView[isIntersecting ? "add" : "delete"](target); if (!isHome) ask(); });
  const know = (node) => {
    if (!relieved.has(node)) { relieved.add(node); if (isSwollen(node)) swollen.add(node); }
  };
  /* Read all, then cancel all: a read after a cancel works out the style of the whole page again. */
  const learn = () => {
    const marks = document.getAnimations().filter(({ animationName }) => animationName === "lit");
    for (const { effect } of marks) know(effect.target);
    for (const mark of marks) mark.cancel();
  };
  learn();
  await new Promise(afterMove);
  learn();
  const isInside = (node) => { for (let at = node.parentElement; at; at = at.parentElement) if (swollen.has(at) || at.matches(STANDS)) return true; return false; };
  const isSmall = (node) => node.matches(SMALL) || (isSwollen(node) && Number(getComputedStyle(node, "::before").getPropertyValue("--thejase-relief-now")) < 0);
  const onPaper = [...document.querySelectorAll(STANDS), ...swollen].filter((node) => !node.closest(NOT_ON_PAPER));
  const things = onPaper.filter((node) => !isSmall(node) && !isInside(node));
  const hosts = Map.groupBy(things, (node) => node.closest(".table") ?? document.body);
  const { sheetOn } = hosts.size ? await import("./shade.js") : {};
  for (const [host, nodes] of hosts) {
    const sheet = await sheetOn(host, nodes);
    if (!sheet) break;
    sheet.host = host;
    host.append(sheet.canvas);
    sheets.push(sheet);
    for (const node of nodes) if (swollen.has(node)) node.dataset.drawn = "";
  }
  const follow = (node) => { if (!("drawn" in node.dataset) && !node.matches(".tile, .sticker")) views.observe(node); };
  if (!isStill) relieved.forEach(follow);
  document.addEventListener("animationstart", ({ animationName, target }) => { if (animationName !== "lit" || relieved.has(target)) return; know(target); target.getAnimations({ subtree: true }).find((mark) => mark.animationName === "lit" && mark.effect.target === target)?.cancel(); if (!isStill) follow(target); });
  sun = home();
  const fit = () => { readSun(); for (const sheet of sheets) { sheet.fit(); sheet.paper = partsOf(sheet.host === document.body ? getComputedStyle(document.body).backgroundColor : getComputedStyle(sheet.host, "::before").backgroundColor); sheet.rise(); sheet.print(printOf); } draw(isStill ? "page" : undefined); };
  fit();
  tell();
  say(isStill ? "still" : "");
  let refits, isFirst = true;
  const refit = () => { refits ??= requestAnimationFrame(() => { refits = undefined; fit(); tell(); }); };
  const sizes = new ResizeObserver(() => {
    if (isFirst) return void (isFirst = false);
    refit();
  });
  const isStuck = (node) => node && (/sticky|fixed/.test(getComputedStyle(node).position) || isStuck(node.parentElement));
  if (things.some(isStuck)) addEventListener("scroll", refit, { passive: true });
  for (const node of [document.body, ...things]) sizes.observe(node);
  addEventListener("look", refit);
  addEventListener("pull", ({ detail }) => { isDirty = true; if (isStill) requestAnimationFrame(() => { recolor(); draw(detail); }); else ask(); });
  if (isStill) return;
  addEventListener("keydown", () => { typed = performance.now(); }, { passive: true });
  addEventListener("pointermove", ({ clientX, clientY, pointerType }) => { if (pointerType !== "touch" && !isTyping()) { say("mouse"); carry(clientX, clientY); } }, { passive: true });
  document.addEventListener("pointerleave", () => { if (!isTyping()) { say(""); goHome(); } });
  addEventListener("focusin", ({ target }) => {
    if (!target.matches(":focus-visible") || isInField()) return;
    const { left, top, width, height } = target.getBoundingClientRect();
    say("keys");
    carry(left + width / 2, top + height / 2);
  });
  addEventListener("scroll", ask, { passive: true });
  for (const kind of ["transitionrun", "transitionend", "transitioncancel"]) document.addEventListener(kind, ({ propertyName, target }) => {
    const moving = { "--thejase-thing-turn": turning, "--thejase-relief-rise": sinking }[propertyName];
    if (!moving) return;
    if (kind === "transitionrun") moving.add(target);
    else if (moving.delete(target)) refit();
    ask();
  });
}
/* A touch laptop has a pointer that hovers, and a tap leaves :hover behind (components/Button.astro). */
for (const kind of ["pointerdown", "pointermove"]) addEventListener(kind, ({ pointerType }) => { if (page.dataset.pointer !== pointerType) page.dataset.pointer = pointerType; }, { capture: true, passive: true });
isStill = calm.matches || touch.matches;
if (!plain.matches) {
  const begin = isStill ? () => (globalThis.requestIdleCallback ?? setTimeout)(start) : start;
  if (document.readyState === "complete") begin();
  else addEventListener("load", begin, { once: true });
}
