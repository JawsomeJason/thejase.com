// Lays the foil on each tile and tells the tile under the pointer where the light is. Tile.astro does the rest.
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const layer = (kind) => Object.assign(document.createElement("i"), { className: kind });
const shapeOf = (logo) => {
  const copy = logo.cloneNode(true);
  copy.setAttribute("preserveAspectRatio", "none");
  return `url("data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}")`;
};
for (const tile of document.querySelectorAll(".tile[data-brand]")) {
  const [face, logo] = [tile.querySelector(".face"), tile.querySelector(".face svg")];
  const stamp = layer("stamp");
  stamp.style.setProperty("--_shape", shapeOf(logo));
  logo.after(stamp);
  face.prepend(layer("foil"), layer("grooves"));
  face.append(layer("rim"));
}

/* Only the parts that shine get the numbers. If the tile did, all styles in it would be worked out again in each frame.
   The script eases them, not a transition: that would work out every style of the tile twice in each frame. */
const PARTS = ".face, .foil, .grooves, .stamp, .rim";
let lit, goal, next, then;
const step = (now) => {
  const share = 1 - Math.exp((then - now) / 45);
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

const light = ({ target, clientX, clientY, pointerType }) => {
  if (pointerType === "touch" || calm.matches) return;
  const tile = target.closest?.(".tile[data-brand]");
  if (!tile) return;
  const box = tile.getBoundingClientRect();
  const part = (at, from, size) => Math.max(-1, Math.min(1, ((at - from) / size) * 2 - 1));
  goal = [part(clientX, box.left, box.width), part(clientY, box.top, box.height)];
  if (tile !== lit?.tile) lit = { tile, at: goal, parts: [...tile.querySelectorAll(PARTS)] };
  if (next) return;
  then = performance.now();
  next = requestAnimationFrame(step);
};
addEventListener("pointerover", light, { passive: true });
addEventListener("pointermove", light, { passive: true });
