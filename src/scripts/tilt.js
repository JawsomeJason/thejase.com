// Lays the foil and the raised layers on each tile and tells the tile under the pointer where the light is. Tile.astro does the rest.
import { leanFor, riseFor } from "./lean.js";
import { levelsOf, raiseLevels } from "./levels.js";
import { turnToPointer } from "./sides.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const GONE_MS = 900;
const layer = (kind) => Object.assign(document.createElement("i"), { className: kind });
const isDark = (color) => Math.max(...color.match(/[\d.]+/g).slice(0, 3).map(Number)) < 90;
const pictureOf = (svg) => {
  svg.setAttribute("preserveAspectRatio", "none");
  return `url("data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}")`;
};
const shapeOf = (logo) => pictureOf(logo.cloneNode(true));
const shapeInsideRimOf = (logo) => {
  const copy = logo.cloneNode(true);
  const { width, height } = getComputedStyle(logo);
  const rim = Math.min(1.4, parseFloat(width) / 360);
  const all = 'x="-100%" y="-100%" width="300%" height="300%"';
  copy.setAttribute("width", width);
  copy.setAttribute("height", height);
  for (const part of copy.querySelectorAll("*")) Object.assign(part.style, { fill: "white", stroke: "black", strokeWidth: `${2 * rim}px`, vectorEffect: "non-scaling-stroke" });
  copy.innerHTML = `<mask id="inside" maskUnits="userSpaceOnUse" ${all}>${copy.innerHTML}</mask><rect ${all} mask="url(#inside)"/>`;
  return pictureOf(copy);
};
for (const tile of document.querySelectorAll(".tile[data-brand]")) {
  const [face, logo] = [tile.querySelector(".face"), tile.querySelector(".face svg")];
  const [stamp, lift, under, bevel, foil] = ["stamp", "lift", "under", "bevel", "foil"].map(layer);
  const isBlack = isDark(getComputedStyle(logo).color);
  tile.classList.toggle("has-black-logo", isBlack);
  stamp.style.setProperty("--_shape", isBlack ? shapeInsideRimOf(logo) : shapeOf(logo));
  logo.after(stamp);
  lift.append(layer("shape"));
  under.append(layer("cast"));
  for (const kind of ["broad dark", "broad light", "near dark", "near light"]) bevel.append(layer(kind));
  for (const side of bevel.children) side.append(layer("round"));
  foil.append(layer("quiet"));
  face.prepend(lift, foil, layer("grooves"), under, bevel);
  face.append(layer("rim"));
}

/* Only the parts that move or shine get the numbers. If the tile did, all styles in it would be worked out again in each frame.
   The script eases them, not a transition: that would work out every style of the tile twice in each frame. */
const PARTS = ".face, .foil, .grooves, .under, .lift, .bevel, .bevel > i, .inner, .stamp, .face svg, .rim, .screen";
let lit, goal, next, then, before;
const step = (now) => {
  const share = 1 - Math.exp(Math.min(0, then - now) / 45);
  then = now;
  const [x, y] = (lit.at = lit.at.map((from, i) => from + (goal[i] - from) * share));
  const there = Math.abs(goal[0] - x) + Math.abs(goal[1] - y) < 0.004;
  if (there) lit.at = goal;
  for (const { style } of lit.parts) {
    style.setProperty("--_lean-x", lit.at[0].toFixed(3));
    style.setProperty("--_lean-y", lit.at[1].toFixed(3));
  }
  next = there ? undefined : requestAnimationFrame(step);
};

const raise = (tile, isUp) => {
  raiseLevels(tile, isUp);
  tile.classList.toggle("leans", isUp);
};
const leaving = new WeakMap();
const rest = (tile) => {
  clearTimeout(leaving.get(tile));
  leaving.set(tile, setTimeout(() => {
    if (tile.matches(":hover, .held")) return rest(tile);
    raise(tile, false);
    delete tile.dataset.from;
  }, GONE_MS));
};
const leave = (to) => {
  if (!lit || lit.tile === to) return;
  cancelAnimationFrame(next);
  next = undefined;
  rest(lit.tile);
  lit = undefined;
};
const enter = (tile, box) => {
  leave(tile);
  lit = { tile, at: goal, parts: [...tile.querySelectorAll(PARTS), ...levelsOf(tile)] };
  clearTimeout(leaving.get(tile));
  raise(tile, true);
  const style = getComputedStyle(tile);
  const [eye, depth] = ["--_eye", "--thejase-depth"].map((name) => parseFloat(style.getPropertyValue(name)));
  tile.style.setProperty("--_tip", `${leanFor(box, eye, depth).toFixed(3)}deg`);
  tile.style.setProperty("--_rise", riseFor(box, depth).toFixed(5));
};
const light = ({ target, clientX, clientY, pointerType }) => {
  if (pointerType === "touch" || calm.matches) return;
  const tile = target.closest?.(".tile[data-brand]");
  const now = [clientX, clientY];
  if (!tile) {
    before = now;
    return leave();
  }
  const box = tile.getBoundingClientRect();
  const part = (at, from, size) => Math.max(-1, Math.min(1, ((at - from) / size) * 2 - 1));
  goal = [part(clientX, box.left, box.width), part(clientY, box.top, box.height)];
  if (tile !== lit?.tile) {
    turnToPointer(tile, box, before, now);
    enter(tile, box);
  }
  before = now;
  if (next) return;
  then = performance.now();
  next = requestAnimationFrame(step);
};

let pressed;
const drop = () => pressed?.classList.remove("down");
addEventListener("pointerover", light, { passive: true });
addEventListener("pointermove", light, { passive: true });
document.documentElement.addEventListener("pointerleave", () => {
  leave();
  before = undefined;
});
addEventListener("pointerdown", (event) => {
  light(event);
  pressed = event.pointerType === "touch" ? undefined : event.target.closest?.(".tile[data-brand]");
  pressed?.classList.add("down");
}, { passive: true });
for (const end of ["pointerup", "pointercancel", "pagehide", "dragend"]) addEventListener(end, drop);

addEventListener("click", (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.target.closest?.(".tile[data-brand]")?.classList.add("closing");
});
/* In the capture phase, so that it runs before the listener in move.js, which measures the tile and takes its picture. */
addEventListener("pageswap", () => {
  for (const tile of document.querySelectorAll(".closing")) tile.style.transition = "none";
}, true);
addEventListener("pageshow", () => {
  cancelAnimationFrame(next);
  next = lit = undefined;
  for (const tile of document.querySelectorAll(".closing")) {
    tile.classList.remove("closing");
    raise(tile, false);
    tile.style.transition = "";
  }
});
