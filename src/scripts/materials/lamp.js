
const page = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)"), touch = matchMedia("(hover: none)"), plain = matchMedia("(forced-colors: active), (prefers-contrast: more)");
const WEIGHT_MS = 110;
const TILE = 10;
const DRAWN_RISE = 0.64;   // the drawn lamp needs less height than the physical one for a shade as long
const HOME_LEAN = 0.0042;

const NOT_ON_PAPER = "dialog, [popover], .screen";
const STEP = 2;
const STEP_PX = 18;   // moves the shade of a button by a quarter of a pixel
const SMALL = "a, button, input, textarea, .strip, :is(a, button) > *";
const STANDS = ".tile:not([data-open]), .sticker, .field";

const PALE = 0.4;

const turning = new Set(), sinking = new Set(), swollen = new Set();
const sheets = [], small = new Map(), inView = new Set(), lit = new Set(), sized = new WeakMap();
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
  const style = getComputedStyle(node), tint = Number(style.getPropertyValue("--thejase-relief-tint") || 0.7);
  return [...partsOf(style.getPropertyValue("--thejase-color-brand") || "#000").map((part) => part * 0.8), tint * pull];
};

/* What the page says about its lamp (styles/materials/light.css). */
let isPhysical = true, high = 220, size = 24, part = 0.36, fade = 1, rim = 11, isStill = false;
const readLamp = () => {
  const root = getComputedStyle(page), number = (name) => Number(root.getPropertyValue(name));
  const grazes = !isStill && number("--thejase-paper-hills") > 0;
  if (grazes || "grazes" in page.dataset) import("./graze.js").then(({ graze }) => graze(grazes));
  [isPhysical, high, size, part, fade, rim] = [root.getPropertyValue("--thejase-lamp-model") === "physical", number("--thejase-lamp-height"), number("--thejase-lamp-size"), number("--thejase-lamp-share"), number("--thejase-lamp-fade"), number("--thejase-edge-width")];
  if (isPhysical && sheets.length) page.dataset.draws = "paper"; else delete page.dataset.draws;   // the drawing holds the paper of the tiles too
};
/* Where the light comes from while the lamp stands still: far up at the top left. */
const SUN = [-0.33, -0.57, 0.75];
/* The lamp as a thing in space. While no mouse is here it goes far up to the top left, and there half of its light still arrives in the middle of the window. */
const physics = () => {
  if (!isPhysical) return { physical: 0, sun: [0, 0, 0] };
  if (isStill) return { physical: 1, sun: SUN, tall: 1700, size: 60, share: part, gain: 1, fade, rim };
  const tall = high * (1700 / high) ** (1 - near), middle = Math.hypot(scrollX + innerWidth / 2 - lamp[0], scrollY + innerHeight / 2 - lamp[1]);
  const arrives = (tall / Math.hypot(tall, middle)) ** (3 * fade);
  return { physical: 1, sun: [0, 0, 0], tall, size: size * (tall / high), share: part, gain: 1 + (0.5 / arrives - 1) * (1 - near), fade, rim };
};
const printOf = (node) => {
  const pull = Math.max(0, Math.min(1, Number(node.style.getPropertyValue("--thejase-pull"))));
  return pull ? [...partsOf(getComputedStyle(node).getPropertyValue("--thejase-relief-print")), 1] : [0, 0, 0, 0];
};

function draw(part) {
  if (!sheets.length) return;
  const height = read("--thejase-light-now"), reach = read("--thejase-light-reach");
  const steep = Math.min(0.8, TILE / Math.max(height - TILE, 1));
  const lean = HOME_LEAN + (steep - HOME_LEAN) * near;
  for (const sheet of sheets) sheet.draw(part, { ...physics(), close: isStill ? 0 : near, paper: sheet.paper, at: lamp, lean, reach, far: 1 + (PALE - 1) * near, wide: Math.hypot(innerWidth, innerHeight) });
}
function turn() {
  const places = [...inView].map((node) => [node, node.getBoundingClientRect(), node.offsetWidth, node.offsetHeight]);
  for (const [node, { left, top, width, height }, wide, tall] of places) {
    if (lit.has(node)) {
      if (sized.get(node) !== `${wide} ${tall}`) {
        sized.set(node, `${wide} ${tall}`);
        node.style.setProperty("--thejase-thing-wide", wide);
        node.style.setProperty("--thejase-thing-tall", tall);
      }
      const at = isHome ? undefined : [lamp[0] - scrollX - left - width / 2, lamp[1] - scrollY - top - height / 2].map((far) => Math.round(far / STEP_PX) * STEP_PX);
      if (String(small.get(node)) === String(at)) continue;
      small.set(node, at);
      ["--thejase-lamp-x", "--thejase-lamp-y"].forEach((name, i) => { if (at) node.style.setProperty(name, at[i]); else node.style.removeProperty(name); });
      continue;
    }
    const angle = isHome ? undefined : Math.round((Math.atan2(lamp[0] - scrollX - left - width / 2, scrollY + top + height / 2 - lamp[1]) * 180) / Math.PI / STEP) * STEP;
    if (small.get(node) === angle) continue;
    small.set(node, angle);
    const side = swollen.has(node) ? "--thejase-lamp-side" : "--thejase-light-azimuth";
    if (angle === undefined) node.style.removeProperty(side);
    else node.style.setProperty(side, `${angle}deg`);
  }
}
function recolor() {
  if (isDirty) for (const sheet of sheets) { sheet.color(tintOf); sheet.print(printOf); }
  isDirty = false;
}
function frame(now) {
  const share = 1 - Math.exp(-Math.min(now - (then ?? now - 16), 50) / WEIGHT_MS), slow = 1 - (1 - share) ** 0.45;
  then = now;
  waits = false;
  const to = isHome ? home() : goal, [x, y] = [to[0] - lamp[0], to[1] - lamp[1]], isThere = Math.hypot(x, y) < 0.4 && Math.abs(Number(!isHome) - near) < 0.004;
  lamp = isThere ? [...to] : [lamp[0] + x * share, lamp[1] + y * share];
  near = isThere ? Number(!isHome) : near + (Number(!isHome) - near) * slow;
  if (turning.size) for (const sheet of sheets) sheet.arrange();
  recolor();
  if (sinking.size) for (const sheet of sheets) sheet.rise(isPhysical ? 1 : DRAWN_RISE);
  draw();
  turn();
  if (isThere && !isRising && !sinking.size && !turning.size) then = undefined;
  else ask();
}
function ask() {
  if (waits || !(sheets.length || inView.size)) return;
  waits = true;
  requestAnimationFrame(frame);
}
const carry = (x, y) => {
  goal = [x + scrollX, y + scrollY];
  isHome = false;
  ask();
};

/* Without a drawing, on a page without tiles or without a graphics card, the lamp still lights the buttons, and CSS keeps the shades of the rest. */
const say = (place) => { if (sheets.length) page.dataset.lamp = place; };

const reliefOf = (node) => getComputedStyle(node).getPropertyValue("--thejase-relief");
const isSwollen = (node) => /swollen|raised/.test(reliefOf(node));

async function start() {
  /* No selector finds a flag, so aspects/lit.css starts an animation on each thing that the lamp has to know. */
  const known = document.getAnimations().filter(({ animationName }) => animationName === "lit").map(({ effect }) => effect.target);
  /* A swollen thing never stops being one, and a hundred animations cost a third of the time of a frame. So each of them ends once the script knows its thing. */
  const know = (node) => { swollen.add(node); node.getAnimations({ subtree: true }).find(({ animationName, effect }) => animationName === "lit" && effect.target === node)?.cancel(); };
  for (const node of known) if (isSwollen(node)) know(node);
  const isInside = (node) => { for (let at = node.parentElement; at; at = at.parentElement) if (swollen.has(at) || at.matches(STANDS)) return true; return false; };
  const isSmall = (node) => node.matches(SMALL) || (isSwollen(node) && Number(getComputedStyle(node, "::before").getPropertyValue("--thejase-relief-now")) < 0);
  const onPaper = [...document.querySelectorAll(STANDS), ...swollen].filter((node) => !node.closest(NOT_ON_PAPER));
  const things = onPaper.filter((node) => !isSmall(node) && !isInside(node));
  const hosts = Map.groupBy(things, (node) => node.closest(".table") ?? document.body);
  const hasOnlyHollowsInView = !hosts.size && onPaper.some((node) => reliefOf(node) === "swollen");
  if (hasOnlyHollowsInView) hosts.set(document.body, []);
  const { sheetOn } = hosts.size ? await import("./shade.js") : {};
  for (const [host, nodes] of hosts) {
    const sheet = await sheetOn(host, nodes);
    if (!sheet) break;
    /* A thing that nobody sees tells the recipe of the relief on this ground (aspects/relief.css). */
    const recipe = Object.assign(document.createElement("i"), { className: "relief-recipe" });
    sheet.recipe = getComputedStyle(recipe, "::before");
    sheet.host = host;
    host.append(sheet.canvas, recipe);
    sheets.push(sheet);
    for (const node of nodes) if (swollen.has(node)) node.dataset.drawn = "";
  }
  const views = new IntersectionObserver((entries) => { for (const { target, isIntersecting } of entries) inView[isIntersecting ? "add" : "delete"](target); if (!isHome) ask(); });
  const turnWithLamp = (node) => { if (swollen.has(node)) node.dataset.turned = ""; views.observe(node); };
  for (const node of onPaper) if (isSmall(node)) turnWithLamp(node);
  const meet = (node) => {
    if (lit.has(node) || swollen.has(node) || node.closest(NOT_ON_PAPER)) return;
    if (!isSwollen(node)) lit.add(node);
    else if (isSmall(node)) know(node);
    else return;
    turnWithLamp(node);
  };
  for (const node of known) meet(node);
  document.addEventListener("animationstart", ({ animationName, target }) => { if (animationName === "lit") meet(target); });
  document.addEventListener("animationcancel", ({ animationName, target }) => {
    if (animationName !== "lit" || !lit.delete(target)) return;
    views.unobserve(target);
    inView.delete(target);
    small.delete(target);
    sized.delete(target);
    for (const name of ["--thejase-lamp-x", "--thejase-lamp-y", "--thejase-thing-wide", "--thejase-thing-tall"]) target.style.removeProperty(name);
  });
  if (!sheets.length && isStill) return;
  styles = getComputedStyle(sheets[0]?.canvas ?? page);
  lamp = home();
  const fit = () => { readLamp(); for (const sheet of sheets) { sheet.fit(); sheet.paper = partsOf(sheet.host === document.body ? getComputedStyle(document.body).backgroundColor : getComputedStyle(sheet.host, "::before").backgroundColor); sheet.follow(sheet.recipe.boxShadow); sheet.rise(isPhysical ? 1 : DRAWN_RISE); sheet.color(tintOf); sheet.print(printOf); } draw(isStill ? "page" : undefined); };
  fit();
  say(isStill ? "still" : "");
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
  addEventListener("look", refit);   // somebody chose another paper or another lamp
  addEventListener("pull", ({ detail }) => { isDirty = true; if (isStill) requestAnimationFrame(() => { recolor(); draw(detail); }); else ask(); });
  if (isStill) return;
  addEventListener("pointermove", ({ clientX, clientY, pointerType }) => { if (pointerType !== "touch" && !isTyping()) { say("mouse"); carry(clientX, clientY); } }, { passive: true });
  document.addEventListener("pointerleave", () => { if (!isTyping()) { isHome = true; say(""); ask(); } });
  addEventListener("focusin", ({ target }) => {
    if (!target.matches(":focus-visible") || isTyping()) return;
    const { left, top, width, height } = target.getBoundingClientRect();
    say("keys");   /* the lamp hangs over the thing with the focus until the mouse moves */
    carry(left + width / 2, top + height / 2);
  });
  addEventListener("scroll", ask, { passive: true });
  /* While a thing turns or is pressed, it is measured again in each frame. */
  for (const kind of ["transitionrun", "transitionend", "transitioncancel"]) document.addEventListener(kind, ({ propertyName, target }) => {
    const moving = { "--thejase-thing-turn": turning, "--thejase-relief-rise": sinking }[propertyName];
    if (!moving) return;
    if (kind === "transitionrun") moving.add(target);
    else if (moving.delete(target)) refit();
    ask();
  });
  for (const kind of ["transitionrun", "transitionend", "transitioncancel"]) sheets[0]?.canvas.addEventListener(kind, ({ propertyName }) => {
    if (propertyName !== "--thejase-light-now") return;
    isRising = kind === "transitionrun";
    ask();
  });
}
/* A touch laptop has a pointer that hovers, and a tap leaves :hover behind (components/Button.astro). */
for (const kind of ["pointerdown", "pointermove"]) addEventListener(kind, ({ pointerType }) => { if (page.dataset.pointer !== pointerType) page.dataset.pointer = pointerType; }, { capture: true, passive: true });
/* A phone and reduced motion get the same paper under a lamp that stands still. It is drawn when the page has nothing else to do. */
isStill = calm.matches || touch.matches;
if (!plain.matches) {
  const begin = isStill ? () => (globalThis.requestIdleCallback ?? setTimeout)(start) : start;
  if (document.readyState === "complete") begin();
  else addEventListener("load", begin, { once: true });
}
