const files = import.meta.glob("../exhibits/*/home-page/levels.js", { eager: true, import: "default" });
const SHIFT_PX = 6;
const sheet = new CSSStyleSheet();
sheet.replaceSync(`
  .level {
    --_far: calc(1px * var(--_level) * var(--_hold, 0) * var(--_more, 1));
    translate: calc(var(--_lean-x) * var(--_far) / var(--_scale, 1)) calc(var(--_lean-y) * var(--_far) / var(--_scale, 1));
    z-index: 1;
  }
  .level.casts { box-shadow: calc(var(--_far) * (0.55 - 0.45 * var(--_lean-x))) calc(var(--_far) * (0.95 - 0.45 * var(--_lean-y))) calc(1.7 * var(--_far)) rgb(0 0 0 / calc(0.36 * var(--_hold, 0))) }
  .picture {
    --_way: calc(-1px * var(--_shift) * var(--_out, 0) * var(--_hold, 0));
    scale: calc(1 + var(--_spare) * var(--_out, 0));
    translate: calc(var(--_lean-x) * var(--_way)) calc(var(--_lean-y) * var(--_way));
  }
`);
const stages = new WeakMap();

const dress = (tile, { css = "", parts = [], pictures = [] }) => {
  const root = tile.querySelector(".screen > *")?.shadowRoot;
  if (!root) return;
  const own = new CSSStyleSheet();
  own.replaceSync(css);
  root.adoptedStyleSheets.push(sheet, own);
  const levels = parts.flatMap(([query, height, isFlat]) => [...root.querySelectorAll(query)].map((part) => {
    part.style.setProperty("--_level", height);
    return { part, names: isFlat ? ["level"] : ["level", "casts"] };
  }));
  stages.set(tile, { levels, pictures: pictures.flatMap((query) => [...root.querySelectorAll(query)]) });
};

const fit = (picture) => {
  const side = Math.min(picture.offsetWidth, picture.offsetHeight);
  const shift = Math.min(SHIFT_PX, 0.045 * side);
  picture.style.setProperty("--_shift", shift.toFixed(2));
  picture.style.setProperty("--_spare", side ? ((2 * shift + 1) / side).toFixed(4) : 0);
};

export const levelsOf = (tile) => {
  const { levels = [], pictures = [] } = stages.get(tile) ?? {};
  return [...levels.map(({ part }) => part), ...pictures];
};
export const raiseLevels = (tile, isUp) => {
  const { levels = [], pictures = [] } = stages.get(tile) ?? {};
  if (isUp) pictures.forEach(fit);
  for (const { part, names } of levels) for (const name of names) part.classList.toggle(name, isUp);
  for (const picture of pictures) picture.classList.toggle("picture", isUp);
};

for (const tile of document.querySelectorAll(".tile[data-brand]")) {
  const levels = files[`../exhibits/${tile.dataset.brand}/home-page/levels.js`];
  if (levels) dress(tile, levels);
}
